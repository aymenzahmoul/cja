import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import {
  articles,
  clients,
  cutOrders,
  cutPieces,
  documents as documentsTable,
  inventoryLines,
  inventorySessions,
  offcuts,
  payments,
  priceHistory,
  settings as settingsTable,
  stock,
  stockMovements,
  suppliers,
  warehouses,
} from "@/db/schema";
import { BRAND } from "./brand";
import { DEMO_ARTICLES, DEMO_CLIENTS, DEMO_DATA_VERSION, DEMO_SUPPLIERS } from "./catalogue";
import { getSettings } from "./data";
import { SCHEMA_STATEMENTS } from "./schema-sql";
import { nextNumero, persistDocument, refreshPaymentStatus, type LinePayload } from "./documents";
import { eq } from "drizzle-orm";

type Art = typeof articles.$inferSelect;

/* ------------------------------- Schéma ---------------------------------- */

/** Colonnes et tables ajoutées au fil des versions (idempotent, sans perte). */
export async function ensureAppSchema(): Promise<void> {
  // Structure complète : sur une base vierge, toutes les tables sont créées ici.
  for (const statement of SCHEMA_STATEMENTS) {
    try {
      await db.execute(sql.raw(statement));
    } catch (error) {
      console.error("[schéma]", error instanceof Error ? error.message : error);
    }
  }
  const statements = [
    sql`ALTER TABLE articles ADD COLUMN IF NOT EXISTS serie text`,
    sql`ALTER TABLE articles ADD COLUMN IF NOT EXISTS code_barres text`,
    sql`ALTER TABLE articles ADD COLUMN IF NOT EXISTS marque text`,
    sql`ALTER TABLE articles ADD COLUMN IF NOT EXISTS image_url text`,
    sql`CREATE TABLE IF NOT EXISTS app_meta (key text PRIMARY KEY, value text, updated_at timestamp with time zone NOT NULL DEFAULT now())`,
    sql`CREATE TABLE IF NOT EXISTS article_images (article_id integer PRIMARY KEY, mime text NOT NULL, data text NOT NULL, updated_at timestamp with time zone NOT NULL DEFAULT now())`,
  ];
  for (const statement of statements) {
    try {
      await db.execute(statement);
    } catch (error) {
      console.error("[schéma]", error instanceof Error ? error.message : error);
    }
  }
}

async function getMeta(key: string): Promise<string | null> {
  try {
    const result = await db.execute<{ value: string | null }>(sql`select value from app_meta where key = ${key}`);
    return result.rows?.[0]?.value ?? null;
  } catch {
    return null;
  }
}

async function setMeta(key: string, value: string) {
  await db.execute(
    sql`insert into app_meta (key, value) values (${key}, ${value})
        on conflict (key) do update set value = excluded.value, updated_at = now()`,
  );
}

export const getDataState = () => getMeta("data_state");

/** Coordonnées CJA : créées sur une base neuve, corrigées si l'ancien nom par défaut est présent. */
export async function ensureCompanySettings(): Promise<void> {
  const identity = {
    companyName: BRAND.legalName,
    address: BRAND.address,
    city: BRAND.city,
    postalCode: BRAND.postalCode,
    phone: BRAND.phone,
    email: BRAND.email,
    website: "www.cja.com.tn",
  };
  const rows = await db.select().from(settingsTable).limit(1);
  if (!rows.length) {
    await db.insert(settingsTable).values({ id: 1, ...identity });
    return;
  }
  if (rows[0].companyName === "Contoir Djerba Aluminium") {
    await db.update(settingsTable).set(identity).where(eq(settingsTable.id, rows[0].id));
  }
}

/* ----------------------------- Remise à zéro ----------------------------- */

const DEFAULT_WAREHOUSES = [
  { code: "DEP", nom: "Dépôt principal", type: "entrepot", adresse: "Km 1, Route de Zarzis — Essouani" },
  { code: "ATL", nom: "Atelier de découpe", type: "magasin", adresse: "Atelier de transformation" },
  { code: "CHU", nom: "Zone chutes", type: "chutes", adresse: "Aire de récupération" },
];

/** Supprime toutes les données commerciales (les comptes et paramètres sont conservés). */
export async function resetBusinessData(options: { keepWarehouses?: boolean } = {}): Promise<void> {
  await ensureAppSchema();
  await db.execute(
    sql`TRUNCATE TABLE document_lines, documents, payments, stock_movements, stock, offcuts, inventory_lines,
        inventory_sessions, cut_pieces, cut_orders, price_history, document_sequences, article_images,
        articles, clients, suppliers RESTART IDENTITY`,
  );
  try {
    await db.execute(sql`TRUNCATE TABLE cash_sessions RESTART IDENTITY`);
  } catch {
    /* table absente : sans objet */
  }
  if (!options.keepWarehouses) await db.execute(sql`TRUNCATE TABLE warehouses RESTART IDENTITY`);
}

/** Base vide, prête pour la saisie des données réelles. */
export async function clearAllData(): Promise<void> {
  await resetBusinessData({ keepWarehouses: true });
  const existing = await db.select({ id: warehouses.id }).from(warehouses).limit(1);
  if (!existing.length) await db.insert(warehouses).values(DEFAULT_WAREHOUSES);
  await setMeta("data_state", "vide");
}

/* -------------------------- Jeu de démonstration -------------------------- */

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const iso = (daysAgo: number) => {
  const d = new Date();
  d.setDate(d.getDate() - Math.max(0, Math.round(daysAgo)));
  return d.toISOString().slice(0, 10);
};
const plusDays = (date: string, days: number) => {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export type SeedReport = { articles: number; clients: number; fournisseurs: number; documents: number; reglements: number };

/**
 * Efface toutes les données et recrée le catalogue par séries (67, 40, 45…),
 * le stock, puis une activité cohérente générée par le moteur documentaire de
 * l'application (numérotation, totaux et mouvements de stock réels).
 */
export async function seedDemoData(): Promise<SeedReport> {
  await resetBusinessData();
  await ensureCompanySettings();
  const settings = await getSettings();
  const tva = Number(settings.tvaDefault) || 19;
  const timbre = Number(settings.timbreFiscal) || 1;
  const rnd = mulberry32(20260467);
  const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));
  const pick = <T,>(list: T[]) => list[Math.floor(rnd() * list.length)];
  const pickDistinct = <T,>(list: T[], n: number) => {
    const pool = [...list];
    const out: T[] = [];
    while (pool.length && out.length < n) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    return out;
  };

  /* Référentiel */
  const whRows = await db.insert(warehouses).values(DEFAULT_WAREHOUSES).returning();
  const [DEP, ATL, CHU] = whRows.map((w) => w.id);

  const supRows = await db
    .insert(suppliers)
    .values(
      DEMO_SUPPLIERS.map((s) => ({
        code: s.code,
        raisonSociale: s.raisonSociale,
        ville: s.ville,
        contactNom: s.contactNom,
        delaiLivraison: s.delaiLivraison,
        conditionsAchat: s.conditionsAchat,
      })),
    )
    .returning();
  const supplierFor = (groupe: string) => supRows[Math.max(0, DEMO_SUPPLIERS.findIndex((s) => s.groupe === groupe))];

  const cliRows = await db
    .insert(clients)
    .values(
      DEMO_CLIENTS.map((c) => ({
        code: c.code,
        raisonSociale: c.raisonSociale,
        categorie: c.categorie,
        niveauPrix: c.niveauPrix,
        ville: c.ville,
        telephone: c.telephone,
        contactNom: c.contactNom,
        conditionsPaiement: c.conditionsPaiement,
        plafondCredit: c.plafondCredit.toFixed(3),
      })),
    )
    .returning();

  const artRows = await db
    .insert(articles)
    .values(
      DEMO_ARTICLES.map((d, index) => ({
        reference: d.reference,
        designation: d.designation,
        famille: d.famille,
        unite: d.unite,
        serie: d.serie,
        dimension: d.dimension,
        longueurStandard: d.longueur.toFixed(1),
        poidsParMetre: d.poids.toFixed(4),
        prixAchat: d.achat.toFixed(3),
        prixGros: (d.detail * 0.88).toFixed(3),
        prixDemiGros: (d.detail * 0.94).toFixed(3),
        prixDetail: d.detail.toFixed(3),
        tva: tva.toFixed(2),
        seuilMin: d.seuil.toFixed(3),
        emplacement: `${d.serie}-${String((index % 12) + 1).padStart(2, "0")}`,
        marque: d.famille === "profil" && /^\d+$/.test(d.serie) ? "TPR" : null,
        actif: true,
      })),
    )
    .returning();
  const byRef = new Map(artRows.map((r) => [r.reference, r]));
  const lowIds = new Set(DEMO_ARTICLES.filter((d) => d.low).map((d) => byRef.get(d.reference)!.id));

  /* Stock initial */
  const avail = new Map<number, number>();
  const stockValues: (typeof stock.$inferInsert)[] = [];
  const movementValues: (typeof stockMovements.$inferInsert)[] = [];
  for (const d of DEMO_ARTICLES) {
    const art = byRef.get(d.reference)!;
    if (d.stock <= 0) continue;
    const atelier = d.famille === "profil" && d.stock >= 60 ? 30 : 0;
    const principal = d.stock - atelier;
    avail.set(art.id, principal);
    stockValues.push({ articleId: art.id, warehouseId: DEP, quantite: principal.toFixed(3) });
    movementValues.push({
      date: iso(190),
      type: "entree",
      articleId: art.id,
      warehouseId: DEP,
      quantite: principal.toFixed(3),
      prixUnitaire: d.achat.toFixed(3),
      motif: "Stock initial — reprise d'inventaire",
      documentRef: "INIT",
    });
    if (atelier > 0) {
      stockValues.push({ articleId: art.id, warehouseId: ATL, quantite: atelier.toFixed(3) });
      movementValues.push({
        date: iso(190),
        type: "entree",
        articleId: art.id,
        warehouseId: ATL,
        quantite: atelier.toFixed(3),
        prixUnitaire: d.achat.toFixed(3),
        motif: "Stock initial — atelier de découpe",
        documentRef: "INIT",
      });
    }
  }
  await db.insert(stock).values(stockValues);
  await db.insert(stockMovements).values(movementValues);

  /* Lignes de documents */
  const sellable = artRows.filter((r) => !lowIds.has(r.id));
  const groups: Record<string, Art[]> = {
    profil: sellable.filter((r) => r.famille === "profil"),
    quincaillerie: sellable.filter((r) => r.famille === "accessoire" || r.famille === "joint"),
    vitrage: sellable.filter((r) => r.famille === "vitrage"),
    volet: sellable.filter((r) => r.famille === "volet" || r.famille === "moteur"),
  };
  const priceFor = (art: Art, level: string) =>
    Number(level === "gros" ? art.prixGros : level === "detail" ? art.prixDetail : art.prixDemiGros);
  const toLine = (art: Art, quantite: number, prixUnitaire: number, remisePct = 0): LinePayload => ({
    articleId: art.id,
    reference: art.reference,
    designation: art.designation,
    unite: art.unite,
    dimension: art.dimension,
    quantite,
    poids: Math.round(quantite * Number(art.poidsParMetre ?? 0) * 1000) / 1000,
    prixUnitaire,
    remisePct,
    tva,
  });
  const saleQty = (art: Art): number => {
    const free = Math.floor(((avail.get(art.id) ?? 0) - Number(art.seuilMin) * 1.25) * 0.4);
    if (free <= 0) return 0;
    if (art.famille === "profil") return Math.min(6 * int(2, 9), Math.floor(free / 6) * 6);
    if (art.unite === "ml") return Math.min(10 * int(4, 25), free);
    if (art.unite === "m2") return Math.min(int(3, 14), free);
    if (Number(art.prixDetail) > 80) return Math.min(int(1, 3), free);
    return Math.min(5 * int(2, 14), free);
  };
  const saleLines = (count: number, level: string): LinePayload[] => {
    const lines: LinePayload[] = [];
    for (const art of pickDistinct(sellable, count + 2)) {
      if (lines.length >= count) break;
      const quantite = saleQty(art);
      if (quantite <= 0) continue;
      avail.set(art.id, (avail.get(art.id) ?? 0) - quantite);
      lines.push(toLine(art, quantite, priceFor(art, level), rnd() > 0.8 ? pick([2, 3, 5]) : 0));
    }
    return lines;
  };
  const purchaseQty = (art: Art) => {
    if (art.famille === "profil") return 6 * int(15, 30);
    if (art.unite === "ml") return 100 * int(3, 8);
    if (art.unite === "m2") return int(20, 40);
    return Number(art.prixDetail) > 80 ? int(4, 8) : 50 * int(2, 6);
  };

  let paymentCount = 0;
  const pay = async (values: typeof payments.$inferInsert) => {
    await db.insert(payments).values(values);
    paymentCount++;
    if (values.documentId) await refreshPaymentStatus(values.documentId);
  };
  const settle = async (docId: number, clientId: number, total: number, date: string, age: number) => {
    const r = rnd();
    const ratio = age > 45 ? (r < 0.72 ? 1 : r < 0.87 ? 0.4 : 0) : age > 20 ? (r < 0.5 ? 1 : r < 0.7 ? 0.4 : 0) : r < 0.25 ? 1 : 0;
    if (ratio === 0) return;
    const mode = pick(["espece", "cheque", "virement", "virement", "cheque", "traite"]);
    const payDate = plusDays(date, int(1, Math.max(2, Math.min(25, age - 1))));
    await pay({
      date: payDate > iso(0) ? iso(0) : payDate,
      sens: "encaissement",
      mode,
      montant: (total * ratio).toFixed(3),
      clientId,
      documentId: docId,
      reference:
        mode === "cheque" ? `CHQ ${int(100000, 999999)}` : mode === "virement" ? `VIR ${int(1000, 9999)}` : mode === "traite" ? `Traite ${int(10, 99)}` : "Espèces",
      echeance: mode === "traite" ? plusDays(date, 60) : null,
      statut: mode === "traite" && age < 40 ? "a_encaisser" : "encaisse",
    });
  };

  /* Événements, exécutés dans l'ordre chronologique */
  type Event = { daysAgo: number; order: number; run: () => Promise<void> };
  const events: Event[] = [];
  let order = 0;
  const at = (daysAgo: number, run: () => Promise<void>) => events.push({ daysAgo: Math.max(0, Math.round(daysAgo)), order: order++, run });

  const purchasePlan = ["profil", "volet", "vitrage", "profil", "quincaillerie", "profil"];
  for (let m = 5; m >= 0; m--) {
    const start = m * 30;

    // Achats : commande → réception (entrée en stock) → facture fournisseur
    const groupe = purchasePlan[m];
    const supplier = supplierFor(groupe);
    let purchase: LinePayload[] = [];
    let orderId = 0;
    let receptionId = 0;
    at(start + 27, async () => {
      purchase = pickDistinct(groups[groupe], Math.min(4, groups[groupe].length)).map((art) => toLine(art, purchaseQty(art), Number(art.prixAchat)));
      const doc = await persistDocument({
        type: "commande_fournisseur",
        date: iso(start + 27),
        supplierId: supplier.id,
        warehouseId: DEP,
        statut: "valide",
        lines: purchase,
        notes: `Réapprovisionnement ${groupe} — délai ${supplier.delaiLivraison} jours.`,
        conditions: supplier.conditionsAchat,
      });
      orderId = doc.id;
    });
    at(start + 21, async () => {
      const doc = await persistDocument({
        type: "reception",
        date: iso(start + 21),
        supplierId: supplier.id,
        warehouseId: DEP,
        statut: "receptionne",
        sourceDocumentId: orderId,
        lines: purchase,
        notes: "Réception contrôlée : quantités conformes.",
      });
      receptionId = doc.id;
      for (const line of purchase) avail.set(line.articleId!, (avail.get(line.articleId!) ?? 0) + line.quantite);
    });
    at(start + 19, async () => {
      const date = iso(start + 19);
      const doc = await persistDocument({
        type: "facture_fournisseur",
        date,
        dateEcheance: plusDays(date, 30),
        supplierId: supplier.id,
        warehouseId: DEP,
        statut: "emise",
        sourceDocumentId: receptionId,
        lines: purchase,
        notes: "Facture fournisseur rapprochée de la réception.",
      });
      if (m >= 1) {
        await pay({
          date: iso(Math.max(0, start + 19 - 14)),
          sens: "decaissement",
          mode: "virement",
          montant: (Number(doc.totalTtc) * (m >= 2 ? 1 : 0.5)).toFixed(3),
          supplierId: supplier.id,
          documentId: doc.id,
          reference: `VIR ${int(1000, 9999)}`,
          statut: "encaisse",
        });
      }
    });

    // Ventes directes
    for (const offset of [24, 17, 11, 4]) {
      at(start + offset, async () => {
        const client = pick(cliRows);
        const lines = saleLines(int(1, 3), client.niveauPrix);
        if (!lines.length) return;
        const date = iso(start + offset);
        const doc = await persistDocument({
          type: "facture",
          date,
          dateEcheance: plusDays(date, client.conditionsPaiement || 0),
          clientId: client.id,
          warehouseId: DEP,
          statut: "emise",
          timbre,
          lines,
          conditions: "Marchandise vendue au départ du dépôt.",
        });
        await settle(doc.id, client.id, Number(doc.totalTtc), date, start + offset);
      });
    }

    // Chaîne complète : devis → commande → livraison → facture
    if (m % 2 === 0) {
      const client = cliRows[(m * 3 + 1) % cliRows.length];
      let chain: LinePayload[] = [];
      let previous = 0;
      at(start + 26, async () => {
        chain = saleLines(int(2, 4), client.niveauPrix);
        if (!chain.length) return;
        const date = iso(start + 26);
        const doc = await persistDocument({
          type: "devis", date, dateValidite: plusDays(date, 30), clientId: client.id, warehouseId: DEP,
          statut: "valide", lines: chain, notes: "Devis accepté par le client.",
        });
        previous = doc.id;
      });
      at(start + 23, async () => {
        if (!chain.length) return;
        const doc = await persistDocument({
          type: "commande_client", date: iso(start + 23), clientId: client.id, warehouseId: DEP,
          statut: "valide", sourceDocumentId: previous, lines: chain,
        });
        previous = doc.id;
      });
      at(start + 20, async () => {
        if (!chain.length) return;
        const doc = await persistDocument({
          type: "bl", date: iso(start + 20), clientId: client.id, warehouseId: DEP,
          statut: "livre", sourceDocumentId: previous, lines: chain, notes: "Livraison signée par le client.",
        });
        previous = doc.id;
      });
      at(start + 18, async () => {
        if (!chain.length) return;
        const date = iso(start + 18);
        const doc = await persistDocument({
          type: "facture", date, dateEcheance: plusDays(date, client.conditionsPaiement || 0), clientId: client.id,
          warehouseId: DEP, statut: "emise", sourceDocumentId: previous, timbre, lines: chain, skipStock: true,
        });
        await db.update(documentsTable).set({ stockApplied: true }).where(eq(documentsTable.id, doc.id));
        await settle(doc.id, client.id, Number(doc.totalTtc), date, start + 18);
      });
    } else {
      // Devis resté ouvert
      at(start + 8, async () => {
        const client = pick(cliRows);
        const date = iso(start + 8);
        const lines = pickDistinct(sellable, 3).map((art) => toLine(art, art.famille === "profil" ? 6 * int(2, 8) : int(2, 20), priceFor(art, client.niveauPrix)));
        await persistDocument({
          type: "devis", date, dateValidite: plusDays(date, 30), clientId: client.id, warehouseId: DEP,
          statut: "envoye", lines, notes: "En attente de la réponse du client.",
        });
      });
    }

    // Retours
    if (m === 3 || m === 1) {
      at(start + 2, async () => {
        const client = pick(cliRows);
        const art = pick(groups.profil);
        await persistDocument({
          type: "avoir", date: iso(start + 2), clientId: client.id, warehouseId: DEP, statut: "valide",
          lines: [toLine(art, 6, priceFor(art, client.niveauPrix))], notes: "Retour d'une barre non utilisée.",
        });
        avail.set(art.id, (avail.get(art.id) ?? 0) + 6);
      });
    }
  }

  // Dossiers en cours
  const lowArts = artRows.filter((r) => lowIds.has(r.id));
  at(6, async () => {
    const client = cliRows[0];
    const lines = ["67101", "67102", "67106", "ACC-67-PG"].map((ref) => byRef.get(ref)!).map((art) => toLine(art, art.famille === "profil" ? 36 : 12, priceFor(art, client.niveauPrix)));
    await persistDocument({
      type: "devis", date: iso(6), dateValidite: plusDays(iso(6), 30), clientId: client.id, warehouseId: DEP,
      statut: "envoye", lines, notes: "Fenêtres battantes série 67 — chantier villa.",
    });
  });
  at(2, async () => {
    const client = cliRows[2];
    const lines = ["40101", "40102", "40104", "ACC-40-RL"].map((ref) => byRef.get(ref)!).map((art) => toLine(art, art.famille === "profil" ? 48 : 40, priceFor(art, client.niveauPrix)));
    await persistDocument({
      type: "devis", date: iso(2), dateValidite: plusDays(iso(2), 30), clientId: client.id, warehouseId: DEP,
      statut: "brouillon", lines, notes: "Baies coulissantes série 40.",
    });
  });
  at(3, async () => {
    await persistDocument({
      type: "demande_achat", date: iso(3), supplierId: supplierFor("profil").id, warehouseId: DEP, statut: "brouillon",
      lines: lowArts.filter((r) => r.famille === "profil").map((art) => toLine(art, 180, Number(art.prixAchat))),
      notes: "Références sous le seuil minimum.",
    });
  });
  at(1, async () => {
    await persistDocument({
      type: "commande_fournisseur", date: iso(1), supplierId: supplierFor("profil").id, warehouseId: DEP, statut: "valide",
      lines: lowArts.filter((r) => r.famille === "profil").slice(0, 2).map((art) => toLine(art, 180, Number(art.prixAchat))),
      notes: "Commande en attente de livraison.",
    });
  });

  events.sort((x, y) => y.daysAgo - x.daysAgo || x.order - y.order);
  for (const event of events) await event.run();

  /* Atelier : ordres de découpe et chutes */
  const cut = async (ref: string, clientIndex: number | null, statut: string, daysAgo: number, bars: number, operateur: string | null, pieces: [string, number, number][]) => {
    const art = byRef.get(ref)!;
    const date = iso(daysAgo);
    const numero = await nextNumero("ordre_decoupe", date);
    const length = Number(art.longueurStandard ?? 6000) || 6000;
    const rows = await db
      .insert(cutOrders)
      .values({
        numero, date, statut, articleId: art.id, warehouseId: ATL,
        clientId: clientIndex === null ? null : cliRows[clientIndex].id,
        longueurBarre: length.toFixed(1), margeChute: "10.00", nombreBarres: bars, operateur,
        notes: `Découpe ${art.designation.toLowerCase()}.`,
      })
      .returning();
    await db.insert(cutPieces).values(
      pieces.map(([designation, longueur, quantite], index) => ({
        cutOrderId: rows[0].id, designation, longueur: longueur.toFixed(1), quantite, ordre: index + 1,
        poids: ((longueur / 1000) * quantite * Number(art.poidsParMetre ?? 0)).toFixed(3),
      })),
    );
    if (statut === "termine") {
      const consumed = (bars * length) / 1000;
      await db.execute(sql`update stock set quantite = quantite - ${consumed.toFixed(3)} where article_id = ${art.id} and warehouse_id = ${ATL}`);
      await db.insert(stockMovements).values({
        date, type: "sortie", articleId: art.id, warehouseId: ATL, quantite: (-consumed).toFixed(3),
        prixUnitaire: art.prixAchat, motif: `Consommation atelier — ${bars} barre(s)`, documentRef: numero,
      });
    }
    return { id: rows[0].id, numero, art };
  };
  const od1 = await cut("67101", 0, "termine", 12, 2, "Ridha (atelier)", [["Montant dormant", 2150, 4], ["Traverse dormant", 1200, 2]]);
  const od2 = await cut("67102", 0, "en_cours", 3, 2, "Sami (atelier)", [["Montant ouvrant", 2050, 4], ["Traverse ouvrant", 550, 4]]);
  await cut("40104", 2, "a_faire", 1, 3, null, [["Montant ouvrant", 2100, 6], ["Montant court", 1400, 3]]);
  await db.insert(offcuts).values([
    { articleId: od1.art.id, warehouseId: CHU, longueur: "1250.0", quantite: 2, statut: "disponible", origine: `${od1.numero} — reste de barre`, cutOrderId: od1.id },
    { articleId: od2.art.id, warehouseId: CHU, longueur: "880.0", quantite: 1, statut: "disponible", origine: `${od2.numero} — reste de barre`, cutOrderId: od2.id },
    { articleId: byRef.get("40101")!.id, warehouseId: CHU, longueur: "420.0", quantite: 3, statut: "declassee", origine: "Chutes trop courtes" },
  ]);

  /* Inventaires */
  const depRows = await db.select().from(stock).where(eq(stock.warehouseId, DEP)).limit(8);
  const done = await db.insert(inventorySessions).values({ reference: `INV-${new Date().getFullYear()}-001`, warehouseId: DEP, date: iso(25), statut: "valide", notes: "Inventaire tournant série 67 — conforme." }).returning();
  if (depRows.length) {
    await db.insert(inventoryLines).values(depRows.map((row) => ({ sessionId: done[0].id, articleId: row.articleId, quantiteTheorique: row.quantite, quantitePhysique: row.quantite, ecart: "0.000" })));
  }
  const atlRows = await db.select().from(stock).where(eq(stock.warehouseId, ATL)).limit(6);
  const draft = await db.insert(inventorySessions).values({ reference: `INV-${new Date().getFullYear()}-002`, warehouseId: ATL, date: iso(1), statut: "brouillon", notes: "Comptage atelier en cours." }).returning();
  if (atlRows.length) {
    await db.insert(inventoryLines).values(
      atlRows.map((row, index) => {
        const theorique = Number(row.quantite);
        const physique = index === 0 ? Math.max(0, theorique - 6) : theorique;
        return { sessionId: draft[0].id, articleId: row.articleId, quantiteTheorique: theorique.toFixed(3), quantitePhysique: physique.toFixed(3), ecart: (physique - theorique).toFixed(3) };
      }),
    );
  }

  /* Historique de prix */
  await db.insert(priceHistory).values(
    (["67101", "67102", "40101"] as const).map((ref, index) => {
      const art = byRef.get(ref)!;
      return {
        articleId: art.id, niveau: "detail", ancienPrix: (Number(art.prixDetail) * 0.96).toFixed(3), nouveauPrix: art.prixDetail,
        motif: "Révision tarifaire fournisseur", createdAt: new Date(`${iso(60 - index * 10)}T10:00:00`),
      };
    }),
  );

  await setMeta("data_state", DEMO_DATA_VERSION);
  const docCount = await db.execute<{ n: string }>(sql`select count(*)::text as n from documents`);
  return {
    articles: artRows.length,
    clients: cliRows.length,
    fournisseurs: supRows.length,
    documents: Number(docCount.rows?.[0]?.n ?? 0),
    reglements: paymentCount,
  };
}

/**
 * Au démarrage : charge le catalogue par séries si la base est vide, ou si elle
 * contient encore l'ancien jeu de démonstration (références PRF-…).
 * Sans effet dès que des données ont été chargées ou vidées volontairement.
 */
export async function autoSeedIfNeeded(): Promise<{ seeded: boolean; reason?: string }> {
  await ensureAppSchema();
  await ensureCompanySettings();
  if (await getMeta("data_state")) return { seeded: false };
  const counts = await db.execute<{ total: string; legacy: string }>(
    sql`select count(*)::text as total,
               count(*) filter (where reference in ('PRF-COU-2R', 'PRF-OUV-55', 'PRF-CHA-48'))::text as legacy
        from articles`,
  );
  const total = Number(counts.rows?.[0]?.total ?? 0);
  const legacy = Number(counts.rows?.[0]?.legacy ?? 0);
  if (total === 0 || legacy > 0) {
    await seedDemoData();
    return { seeded: true, reason: total === 0 ? "base vide" : "ancien jeu de démonstration remplacé" };
  }
  await setMeta("data_state", "existant");
  return { seeded: false };
}
