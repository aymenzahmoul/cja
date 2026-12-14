"use server";

import { db } from "@/db";
import {
  articles,
  clients,
  cutOrders,
  cutPieces,
  documentLines,
  documents,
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
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { num, r3, todayISO } from "./format";
import {
  applyStockToDocument,
  nextNumero,
  persistDocument,
  refreshPaymentStatus,
  type LinePayload,
  type NumberingMap,
} from "./documents";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const nbr = (fd: FormData, k: string) => num(fd.get(k));
const intOrNull = (fd: FormData, k: string) => {
  const n = num(fd.get(k));
  return n > 0 ? Math.trunc(n) : null;
};
const bool = (fd: FormData, k: string) => ["on", "true", "1"].includes(String(fd.get(k) ?? ""));

function parseLines(fd: FormData): LinePayload[] {
  try {
    const raw = str(fd, "lines");
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LinePayload[]) : [];
  } catch {
    return [];
  }
}

async function refreshArticlePrices(id: number, motif: string) {
  revalidatePath("/articles");
  return id;
}

/* ------------------------------- Référentiel ------------------------------ */

export async function saveClientAction(fd: FormData) {
  const id = intOrNull(fd, "id");
  const data = {
    code: str(fd, "code") || `CLI-${Date.now().toString().slice(-5)}`,
    raisonSociale: str(fd, "raisonSociale"),
    categorie: str(fd, "categorie") || "menuiserie",
    niveauPrix: str(fd, "niveauPrix") || "demi_gros",
    matriculeFiscal: str(fd, "matriculeFiscal") || null,
    adresse: str(fd, "adresse") || null,
    ville: str(fd, "ville") || null,
    telephone: str(fd, "telephone") || null,
    email: str(fd, "email") || null,
    contactNom: str(fd, "contactNom") || null,
    conditionsPaiement: Math.trunc(nbr(fd, "conditionsPaiement")),
    plafondCredit: nbr(fd, "plafondCredit").toFixed(3),
    notes: str(fd, "notes") || null,
    actif: bool(fd, "actif"),
  };
  if (!data.raisonSociale) redirect("/clients?err=raison");
  if (id) {
    await db.update(clients).set(data).where(eq(clients.id, id));
    revalidatePath(`/clients/${id}`);
    revalidatePath("/clients");
    redirect(`/clients/${id}?ok=1`);
  }
  const rows = await db.insert(clients).values(data).returning();
  revalidatePath("/clients");
  redirect(`/clients/${rows[0].id}?ok=1`);
}

export async function saveSupplierAction(fd: FormData) {
  const id = intOrNull(fd, "id");
  const data = {
    code: str(fd, "code") || `FRN-${Date.now().toString().slice(-5)}`,
    raisonSociale: str(fd, "raisonSociale"),
    matriculeFiscal: str(fd, "matriculeFiscal") || null,
    adresse: str(fd, "adresse") || null,
    ville: str(fd, "ville") || null,
    telephone: str(fd, "telephone") || null,
    email: str(fd, "email") || null,
    contactNom: str(fd, "contactNom") || null,
    delaiLivraison: Math.trunc(nbr(fd, "delaiLivraison")),
    conditionsAchat: str(fd, "conditionsAchat") || null,
    notes: str(fd, "notes") || null,
    actif: bool(fd, "actif"),
  };
  if (!data.raisonSociale) redirect("/fournisseurs?err=raison");
  if (id) {
    await db.update(suppliers).set(data).where(eq(suppliers.id, id));
    revalidatePath(`/fournisseurs/${id}`);
    redirect(`/fournisseurs/${id}?ok=1`);
  }
  const rows = await db.insert(suppliers).values(data).returning();
  revalidatePath("/fournisseurs");
  redirect(`/fournisseurs/${rows[0].id}?ok=1`);
}

export async function saveArticleAction(fd: FormData) {
  const id = intOrNull(fd, "id");
  const data = {
    reference: str(fd, "reference"),
    designation: str(fd, "designation"),
    famille: str(fd, "famille") || "profil",
    unite: str(fd, "unite") || "ml",
    dimension: str(fd, "dimension") || null,
    longueurStandard: nbr(fd, "longueurStandard").toFixed(1),
    poidsParMetre: nbr(fd, "poidsParMetre").toFixed(4),
    prixAchat: nbr(fd, "prixAchat").toFixed(3),
    prixGros: nbr(fd, "prixGros").toFixed(3),
    prixDemiGros: nbr(fd, "prixDemiGros").toFixed(3),
    prixDetail: nbr(fd, "prixDetail").toFixed(3),
    tva: nbr(fd, "tva").toFixed(2),
    seuilMin: nbr(fd, "seuilMin").toFixed(3),
    emplacement: str(fd, "emplacement") || null,
    codeBarres: str(fd, "codeBarres") || null,
    marque: str(fd, "marque") || null,
    serie: str(fd, "serie") || null,
    notes: str(fd, "notes") || null,
    actif: bool(fd, "actif"),
  };
  if (!data.reference || !data.designation) redirect("/articles?err=champs");
  if (id) {
    const before = (await db.select().from(articles).where(eq(articles.id, id)).limit(1))[0];
    await db.update(articles).set(data).where(eq(articles.id, id));
    await applyArticleImage(id, fd);
    if (before) {
      const levels: [string, string, string][] = [
        ["gros", num(before.prixGros).toFixed(3), data.prixGros],
        ["demi_gros", num(before.prixDemiGros).toFixed(3), data.prixDemiGros],
        ["detail", num(before.prixDetail).toFixed(3), data.prixDetail],
      ];
      const changes = levels.filter(([, oldP, newP]) => oldP !== newP);
      if (changes.length) {
        await db.insert(priceHistory).values(
          changes.map(([niveau, oldP, newP]) => ({
            articleId: id,
            niveau,
            ancienPrix: oldP,
            nouveauPrix: newP,
            motif: str(fd, "motifPrix") || "Mise à jour grille tarifaire",
          })),
        );
      }
    }
    await refreshArticlePrices(id, "Mise à jour");
    revalidatePath(`/articles/${id}`);
    redirect(`/articles/${id}?ok=1`);
  }
  const rows = await db.insert(articles).values(data).returning();
  await applyArticleImage(rows[0].id, fd);
  revalidatePath("/articles");
  redirect(`/articles/${rows[0].id}?ok=1`);
}

export async function saveWarehouseAction(fd: FormData) {
  const data = {
    code: str(fd, "code") || `DEP-${Date.now().toString().slice(-4)}`,
    nom: str(fd, "nom"),
    type: str(fd, "type") || "entrepot",
    adresse: str(fd, "adresse") || null,
  };
  if (!data.nom) redirect("/stock?err=depot");
  await db.insert(warehouses).values(data);
  revalidatePath("/stock");
  redirect("/stock?ok=depot");
}

/* ----------------------------------- Stock -------------------------------- */

export async function createMovementAction(fd: FormData) {
  const type = str(fd, "type") || "entree";
  const articleId = intOrNull(fd, "articleId");
  const warehouseId = intOrNull(fd, "warehouseId");
  const destId = intOrNull(fd, "warehouseDestId");
  const quantite = Math.abs(nbr(fd, "quantite"));
  const date = str(fd, "date") || todayISO();
  if (!articleId || !warehouseId || quantite === 0) redirect("/stock/mouvements?err=champs");
  const prixUnitaire = nbr(fd, "prixUnitaire");
  const motif = str(fd, "motif") || null;

  const delta = (wid: number, v: number) =>
    db
      .insert(stock)
      .values({ articleId, warehouseId: wid, quantite: v.toFixed(3) })
      .onConflictDoUpdate({
        target: [stock.articleId, stock.warehouseId],
        set: { quantite: sql`${stock.quantite} + ${v.toFixed(3)}`, updatedAt: new Date() },
      });

  if (type === "transfert" && destId) {
    await delta(warehouseId, -quantite);
    await delta(destId, quantite);
    await db.insert(stockMovements).values({
      date, type, articleId, warehouseId, warehouseDestId: destId,
      quantite: (-quantite).toFixed(3), prixUnitaire: prixUnitaire.toFixed(3), motif,
    });
    await db.insert(stockMovements).values({
      date, type, articleId, warehouseId: destId, warehouseDestId: warehouseId,
      quantite: quantite.toFixed(3), prixUnitaire: prixUnitaire.toFixed(3), motif,
    });
  } else {
    const signed = type === "sortie" ? -quantite : quantite;
    await delta(warehouseId, signed);
    await db.insert(stockMovements).values({
      date, type, articleId, warehouseId, quantite: signed.toFixed(3),
      prixUnitaire: prixUnitaire.toFixed(3), motif,
    });
  }
  revalidatePath("/stock");
  revalidatePath("/stock/mouvements");
  redirect("/stock/mouvements?ok=1");
}

export async function setOffcutStatusAction(fd: FormData) {
  const id = intOrNull(fd, "id");
  const statut = str(fd, "statut");
  if (!id || !["disponible", "reutilisee", "declassee"].includes(statut)) redirect("/stock?err=chute");
  await db.update(offcuts).set({ statut }).where(eq(offcuts.id, id));
  revalidatePath("/stock");
  redirect("/stock?ok=chute");
}

export async function createOffcutAction(fd: FormData) {
  const articleId = intOrNull(fd, "articleId");
  const warehouseId = intOrNull(fd, "warehouseId");
  if (!articleId || !warehouseId) redirect("/production?err=chute");
  await db.insert(offcuts).values({
    articleId,
    warehouseId,
    longueur: nbr(fd, "longueur").toFixed(1),
    largeur: str(fd, "largeur") ? nbr(fd, "largeur").toFixed(1) : null,
    quantite: Math.max(1, Math.trunc(nbr(fd, "quantite"))),
    statut: "disponible",
    origine: str(fd, "origine") || null,
    cutOrderId: intOrNull(fd, "cutOrderId"),
  });
  revalidatePath("/stock");
  revalidatePath("/production");
  redirect(str(fd, "redirectTo") || "/stock?ok=chute");
}

export async function createInventorySessionAction(fd: FormData) {
  const warehouseId = intOrNull(fd, "warehouseId");
  const date = str(fd, "date") || todayISO();
  if (!warehouseId) redirect("/stock/inventaire?err=depot");
  const year = new Date().getFullYear();
  const count = (await db.select({ id: inventorySessions.id }).from(inventorySessions)).length + 1;
  const rows = await db
    .insert(inventorySessions)
    .values({
      reference: `INV-${year}-${String(count).padStart(3, "0")}`,
      warehouseId,
      date,
      statut: "brouillon",
      notes: str(fd, "notes") || null,
    })
    .returning();
  const stockRows = await db.select().from(stock).where(eq(stock.warehouseId, warehouseId));
  if (stockRows.length) {
    await db.insert(inventoryLines).values(
      stockRows.map((s) => ({
        sessionId: rows[0].id,
        articleId: s.articleId,
        quantiteTheorique: s.quantite,
        quantitePhysique: s.quantite,
        ecart: "0.000",
      })),
    );
  }
  revalidatePath("/stock/inventaire");
  redirect("/stock/inventaire?ok=creation");
}

export async function saveInventoryCountsAction(fd: FormData) {
  const sessionId = intOrNull(fd, "sessionId");
  if (!sessionId) redirect("/stock/inventaire?err=session");
  const lines = await db.select().from(inventoryLines).where(eq(inventoryLines.sessionId, sessionId));
  for (const line of lines) {
    const key = `count_${line.id}`;
    if (fd.has(key)) {
      const phys = num(fd.get(key));
      await db
        .update(inventoryLines)
        .set({ quantitePhysique: phys.toFixed(3), ecart: (phys - num(line.quantiteTheorique)).toFixed(3) })
        .where(eq(inventoryLines.id, line.id));
    }
  }
  revalidatePath("/stock/inventaire");
  redirect("/stock/inventaire?ok=comptage");
}

export async function validateInventoryAction(fd: FormData) {
  const sessionId = intOrNull(fd, "sessionId");
  if (!sessionId) redirect("/stock/inventaire?err=session");
  const session = (await db.select().from(inventorySessions).where(eq(inventorySessions.id, sessionId)).limit(1))[0];
  if (!session) redirect("/stock/inventaire?err=session");
  const lines = await db.select().from(inventoryLines).where(eq(inventoryLines.sessionId, sessionId));
  for (const line of lines) {
    const ecart = num(line.ecart);
    if (Math.abs(ecart) < 0.0005) continue;
    await db
      .insert(stock)
      .values({ articleId: line.articleId, warehouseId: session.warehouseId, quantite: line.quantitePhysique })
      .onConflictDoUpdate({
        target: [stock.articleId, stock.warehouseId],
        set: { quantite: line.quantitePhysique, updatedAt: new Date() },
      });
    await db.insert(stockMovements).values({
      date: session.date,
      type: "ajustement",
      articleId: line.articleId,
      warehouseId: session.warehouseId,
      quantite: ecart.toFixed(3),
      motif: `Inventaire ${session.reference} — écart constaté`,
      documentRef: session.reference,
    });
  }
  await db.update(inventorySessions).set({ statut: "valide" }).where(eq(inventorySessions.id, sessionId));
  revalidatePath("/stock");
  revalidatePath("/stock/inventaire");
  redirect("/stock/inventaire?ok=validation");
}

/* -------------------------------- Documents ------------------------------- */

export async function createDocumentAction(fd: FormData) {
  const type = str(fd, "type");
  const date = str(fd, "date") || todayISO();
  const lines = parseLines(fd);
  const statut = str(fd, "statut") || "brouillon";
  if (!["devis", "commande_client", "bl", "facture", "avoir", "demande_achat", "commande_fournisseur", "reception", "facture_fournisseur"].includes(type)) {
    redirect("/ventes?err=type");
  }
  if (!lines.length) {
    redirect(`/${type.includes("achat") || type.includes("fournisseur") || type === "reception" ? "achats" : "ventes"}/nouveau?type=${type}&err=lignes`);
  }
  const doc = await persistDocument({
    type,
    date,
    dateValidite: str(fd, "dateValidite") || null,
    dateEcheance: str(fd, "dateEcheance") || null,
    clientId: intOrNull(fd, "clientId"),
    supplierId: intOrNull(fd, "supplierId"),
    warehouseId: intOrNull(fd, "warehouseId"),
    referenceExterne: str(fd, "referenceExterne") || null,
    statut,
    remiseGlobalePct: nbr(fd, "remiseGlobalePct"),
    timbre: nbr(fd, "timbre"),
    notes: str(fd, "notes") || null,
    conditions: str(fd, "conditions") || null,
    lines,
  });
  revalidatePath("/ventes");
  revalidatePath("/achats");
  revalidatePath("/");
  redirect(`${["demande_achat", "commande_fournisseur", "reception", "facture_fournisseur"].includes(type) ? "/achats" : "/ventes"}/${doc.id}`);
}

export async function convertDocumentAction(fd: FormData) {
  const id = intOrNull(fd, "id");
  const target = str(fd, "target");
  if (!id || !target) redirect("/ventes?err=conversion");
  const src = (await db.select().from(documents).where(eq(documents.id, id)).limit(1))[0];
  if (!src) redirect("/ventes?err=introuvable");
  const lines = await db.select().from(documentLines).where(eq(documentLines.documentId, id));
  if (!lines.length) redirect(`${target.includes("achat") || target.includes("fournisseur") || target === "reception" ? "/achats" : "/ventes"}/${id}?err=lignes`);
  const today = todayISO();
  const isPurchase = ["demande_achat", "commande_fournisseur", "reception", "facture_fournisseur"].includes(target);
  const settingsRow = (await db.select().from(settingsTable).limit(1))[0];
  const isInvoice = ["facture", "avoir", "facture_fournisseur"].includes(target);
  const client = src.clientId ? (await db.select().from(clients).where(eq(clients.id, src.clientId)).limit(1))[0] : null;
  const statut =
    target === "commande_client" || target === "commande_fournisseur" || target === "avoir"
      ? "valide"
      : target === "bl"
        ? "livre"
        : target === "reception"
          ? "receptionne"
          : "emise";
  const doc = await persistDocument({
    type: target,
    date: today,
    dateValidite: target === "devis" ? today : null,
    dateEcheance: isInvoice ? new Date(Date.now() + (client?.conditionsPaiement ?? settingsRow?.paymentTermsDays ?? 30) * 86400000).toISOString().slice(0, 10) : null,
    clientId: src.clientId,
    supplierId: src.supplierId,
    warehouseId: src.warehouseId,
    referenceExterne: src.numero,
    statut,
    sourceDocumentId: src.id,
    remiseGlobalePct: num(src.remiseGlobalePct),
    timbre: isInvoice && target !== "facture_fournisseur" ? num(settingsRow?.timbreFiscal ?? 1) : 0,
    notes: src.notes,
    conditions: src.conditions,
    // Le BL a déjà mouvementé le stock : la facture issue du BL ne doit pas le refaire.
    skipStock: src.type === "bl" || src.type === "reception",
    lines: lines.map((l) => ({
      articleId: l.articleId,
      reference: l.reference,
      designation: l.designation,
      unite: l.unite,
      dimension: l.dimension,
      longueur: l.longueur ? num(l.longueur) : null,
      largeur: l.largeur ? num(l.largeur) : null,
      nombre: l.nombre ? num(l.nombre) : null,
      surMesure: l.surMesure,
      quantite: num(l.quantite),
      poids: num(l.poids),
      prixUnitaire: num(l.prixUnitaire),
      remisePct: num(l.remisePct),
      tva: num(l.tva),
    })),
  });
  // Un BL déjà mouvementé ne doit pas impacter deux fois le stock.
  if (src.type === "bl" && !isPurchase) {
    await db.update(documents).set({ stockApplied: true }).where(eq(documents.id, doc.id));
  }
  if (src.type === "devis") {
    await db.update(documents).set({ statut: "valide" }).where(eq(documents.id, src.id));
  }
  revalidatePath("/ventes");
  revalidatePath("/achats");
  redirect(`${isPurchase ? "/achats" : "/ventes"}/${doc.id}?ok=conversion`);
}

export async function updateDocumentStatusAction(fd: FormData) {
  const id = intOrNull(fd, "id");
  const statut = str(fd, "statut");
  if (!id || !statut) redirect("/ventes");
  await db.update(documents).set({ statut }).where(eq(documents.id, id));
  if (["livre", "emise", "receptionne"].includes(statut)) {
    await applyStockToDocument(id);
  }
  const doc = (await db.select().from(documents).where(eq(documents.id, id)).limit(1))[0];
  revalidatePath("/ventes");
  revalidatePath("/achats");
  redirect(`${doc && ["demande_achat", "commande_fournisseur", "reception", "facture_fournisseur"].includes(doc.type) ? "/achats" : "/ventes"}/${id}?ok=statut`);
}

export async function addPaymentAction(fd: FormData) {
  const date = str(fd, "date") || todayISO();
  const montant = nbr(fd, "montant");
  const sens = str(fd, "sens") === "decaissement" ? "decaissement" : "encaissement";
  const documentId = intOrNull(fd, "documentId");
  const clientId = intOrNull(fd, "clientId");
  const supplierId = intOrNull(fd, "supplierId");
  const redirectTo = str(fd, "redirectTo") || (sens === "encaissement" ? "/ventes" : "/achats");
  if (montant <= 0) redirect(`${redirectTo}?err=montant`);
  await db.insert(payments).values({
    date,
    sens,
    mode: str(fd, "mode") || "espece",
    montant: montant.toFixed(3),
    clientId: sens === "encaissement" ? clientId : null,
    supplierId: sens === "decaissement" ? supplierId : null,
    documentId,
    reference: str(fd, "reference") || null,
    echeance: str(fd, "echeance") || null,
    statut: str(fd, "statut") || "encaisse",
    notes: str(fd, "notes") || null,
  });
  if (documentId) await refreshPaymentStatus(documentId);
  revalidatePath("/ventes");
  revalidatePath("/achats");
  revalidatePath("/comptabilite");
  revalidatePath("/");
  redirect(`${redirectTo}${redirectTo.includes("?") ? "&" : "?"}ok=reglement`);
}

export async function markPaymentAction(fd: FormData) {
  const id = intOrNull(fd, "id");
  const statut = str(fd, "statut") || "encaisse";
  if (!id) redirect("/comptabilite?err=reglement");
  await db.update(payments).set({ statut }).where(eq(payments.id, id));
  revalidatePath("/comptabilite");
  revalidatePath("/ventes");
  redirect(str(fd, "redirectTo") || "/comptabilite?ok=reglement");
}

/* --------------------------------- Découpe -------------------------------- */

export async function createCutOrderAction(fd: FormData) {
  const articleId = intOrNull(fd, "articleId");
  const warehouseId = intOrNull(fd, "warehouseId");
  if (!articleId || !warehouseId) redirect("/production/nouveau?err=champs");
  const date = str(fd, "date") || todayISO();
  let pieces: { designation: string; longueur: number; largeur?: number | null; quantite: number }[] = [];
  try {
    const parsed = JSON.parse(str(fd, "pieces") || "[]");
    if (Array.isArray(parsed)) pieces = parsed;
  } catch {}
  pieces = pieces.filter((p) => p.designation && num(p.longueur) > 0 && num(p.quantite) > 0);
  if (!pieces.length) redirect("/production/nouveau?err=pieces");
  const numero = await nextNumero("ordre_decoupe", date);
  const rows = await db
    .insert(cutOrders)
    .values({
      numero,
      date,
      statut: "a_faire",
      articleId,
      warehouseId,
      clientId: intOrNull(fd, "clientId"),
      documentId: intOrNull(fd, "documentId"),
      longueurBarre: nbr(fd, "longueurBarre").toFixed(1),
      margeChute: nbr(fd, "margeChute").toFixed(2),
      nombreBarres: Math.max(1, Math.trunc(nbr(fd, "nombreBarres"))),
      operateur: str(fd, "operateur") || null,
      notes: str(fd, "notes") || null,
    })
    .returning();
  const article = (await db.select().from(articles).where(eq(articles.id, articleId)).limit(1))[0];
  await db.insert(cutPieces).values(
    pieces.map((p, idx) => ({
      cutOrderId: rows[0].id,
      designation: p.designation,
      longueur: num(p.longueur).toFixed(1),
      largeur: p.largeur ? num(p.largeur).toFixed(1) : null,
      quantite: Math.max(1, Math.trunc(num(p.quantite))),
      poids: r3((num(p.longueur) / 1000) * num(p.quantite) * num(article?.poidsParMetre)).toFixed(3),
      ordre: idx + 1,
    })),
  );
  revalidatePath("/production");
  redirect(`/production/${rows[0].id}?ok=creation`);
}

export async function updateCutStatusAction(fd: FormData) {
  const id = intOrNull(fd, "id");
  const statut = str(fd, "statut");
  if (!id || !["a_faire", "en_cours", "termine"].includes(statut)) redirect("/production?err=statut");
  const order = (await db.select().from(cutOrders).where(eq(cutOrders.id, id)).limit(1))[0];
  if (!order) redirect("/production");
  await db.update(cutOrders).set({ statut }).where(eq(cutOrders.id, id));
  if (statut === "termine") {
    const already = await db
      .select({ id: stockMovements.id })
      .from(stockMovements)
      .where(and(eq(stockMovements.documentRef, order.numero), eq(stockMovements.type, "sortie")))
      .limit(1);
    if (!already.length) {
      const qty = r3((num(order.nombreBarres) * num(order.longueurBarre)) / 1000);
      if (qty > 0) {
        await db
          .insert(stock)
          .values({ articleId: order.articleId, warehouseId: order.warehouseId, quantite: (-qty).toFixed(3) })
          .onConflictDoUpdate({
            target: [stock.articleId, stock.warehouseId],
            set: { quantite: sql`${stock.quantite} - ${qty.toFixed(3)}`, updatedAt: new Date() },
          });
        await db.insert(stockMovements).values({
          date: todayISO(),
          type: "sortie",
          articleId: order.articleId,
          warehouseId: order.warehouseId,
          quantite: (-qty).toFixed(3),
          motif: `Consommation atelier — ${order.nombreBarres} barre(s) de ${num(order.longueurBarre)} mm`,
          documentRef: order.numero,
        });
      }
    }
  }
  revalidatePath("/production");
  revalidatePath("/stock");
  redirect(`/production/${id}?ok=statut`);
}

/* ------------------------------- Paramètres ------------------------------- */

export async function saveSettingsAction(fd: FormData) {
  const types = [
    "devis", "commande_client", "bl", "facture", "avoir",
    "demande_achat", "commande_fournisseur", "reception", "facture_fournisseur",
    "ordre_decoupe",
  ];
  const numbering: NumberingMap = {};
  for (const t of types) {
    numbering[t] = {
      prefix: str(fd, `prefix_${t}`) || t.slice(0, 3).toUpperCase(),
      padding: Math.min(8, Math.max(1, Math.trunc(nbr(fd, `padding_${t}`) || 4))),
    };
  }
  await db
    .update(settingsTable)
    .set({
      companyName: str(fd, "companyName"),
      legalForm: str(fd, "legalForm") || null,
      address: str(fd, "address") || null,
      city: str(fd, "city") || null,
      postalCode: str(fd, "postalCode") || null,
      phone: str(fd, "phone") || null,
      email: str(fd, "email") || null,
      website: str(fd, "website") || null,
      matriculeFiscal: str(fd, "matriculeFiscal") || null,
      rc: str(fd, "rc") || null,
      rib: str(fd, "rib") || null,
      bank: str(fd, "bank") || null,
      tvaDefault: nbr(fd, "tvaDefault").toFixed(2),
      timbreFiscal: nbr(fd, "timbreFiscal").toFixed(3),
      paymentTermsDays: Math.trunc(nbr(fd, "paymentTermsDays")),
      cutWasteMargin: nbr(fd, "cutWasteMargin").toFixed(2),
      legalMentions: str(fd, "legalMentions") || null,
      numbering,
      updatedAt: new Date(),
    })
    .where(eq(settingsTable.id, 1));
  revalidatePath("/parametres");
  revalidatePath("/");
  redirect("/parametres?ok=1");
}

/* --------------------------------- Utilitaires ---------------------------- */

export async function deleteDocumentAction(fd: FormData) {
  const id = intOrNull(fd, "id");
  if (!id) redirect("/ventes");
  const doc = (await db.select().from(documents).where(eq(documents.id, id)).limit(1))[0];
  if (!doc) redirect("/ventes");
  if (doc.stockApplied) redirect(`${doc.type.includes("fournisseur") || doc.type === "reception" ? "/achats" : "/ventes"}/${id}?err=stock`);
  await db.delete(documentLines).where(eq(documentLines.documentId, id));
  await db.delete(documents).where(eq(documents.id, id));
  await db.delete(payments).where(eq(payments.documentId, id));
  revalidatePath("/ventes");
  revalidatePath("/achats");
  redirect(`${["demande_achat", "commande_fournisseur", "reception", "facture_fournisseur"].includes(doc.type) ? "/achats" : "/ventes"}?ok=suppression`);
}

export async function seedDemoCutPiecesAction(fd: FormData) {
  const id = intOrNull(fd, "id");
  if (!id) redirect("/production");
  const articleId = intOrNull(fd, "articleId");
  if (!articleId) redirect(`/production/${id}`);
  const rows = await db.select().from(cutPieces).where(eq(cutPieces.cutOrderId, id));
  if (rows.length) redirect(`/production/${id}?ok=existant`);
  await db.insert(cutPieces).values([
    { cutOrderId: id, designation: "Montant", longueur: "2100.0", quantite: 2, ordre: 1, poids: "0.000" },
    { cutOrderId: id, designation: "Traverse", longueur: "1200.0", quantite: 2, ordre: 2, poids: "0.000" },
  ]);
  revalidatePath(`/production/${id}`);
  redirect(`/production/${id}?ok=pieces`);
}


/* --------------------------- Ajout rapide au stock ------------------------ */

async function applyArticleImage(id: number, fd: FormData) {
  const { removeArticleImage, storeArticleImage } = await import("./article-images");
  const data = String(fd.get("imageData") ?? "");
  if (data.startsWith("data:image/")) await storeArticleImage(id, data);
  else if (String(fd.get("removeImage") ?? "") === "1") await removeArticleImage(id);
}

/** Crée l'article, son stock initial et sa photo en une seule étape. */
export async function quickAddArticleAction(fd: FormData) {
  const reference = str(fd, "reference");
  const designation = str(fd, "designation");
  const serie = str(fd, "serie");
  const back = `/articles/nouveau${serie ? `?serie=${encodeURIComponent(serie)}` : ""}`;
  const withParam = (extra: string) => `${back}${back.includes("?") ? "&" : "?"}${extra}`;
  const prixVente = nbr(fd, "prixVente");
  if (!reference || !designation || prixVente <= 0) redirect(withParam("err=champs"));

  const existing = await db
    .select({ id: articles.id })
    .from(articles)
    .where(sql`lower(${articles.reference}) = ${reference.toLowerCase()}`)
    .limit(1);
  if (existing.length) redirect(withParam(`err=doublon&ref=${encodeURIComponent(reference)}`));

  const settingsRow = (await db.select().from(settingsTable).limit(1))[0];
  const { serieInfo } = await import("./catalogue");
  const info = serieInfo(serie);
  const famille = str(fd, "famille") || info.famille;
  const unite = str(fd, "unite") || info.unite;
  const prixDemiGros = nbr(fd, "prixDemiGros") || prixVente * 0.94;
  const prixGros = nbr(fd, "prixGros") || prixVente * 0.88;
  const tva = str(fd, "tva") ? nbr(fd, "tva") : num(settingsRow?.tvaDefault ?? 19);
  const longueur = nbr(fd, "longueurStandard");
  const quantite = Math.max(0, nbr(fd, "quantite"));
  const warehouseId = intOrNull(fd, "warehouseId");

  const rows = await db
    .insert(articles)
    .values({
      reference,
      designation,
      famille,
      unite,
      serie: serie || null,
      dimension: str(fd, "dimension") || (longueur > 0 ? `barre ${longueur / 1000} m` : null),
      longueurStandard: longueur.toFixed(1),
      poidsParMetre: nbr(fd, "poidsParMetre").toFixed(4),
      prixAchat: nbr(fd, "prixAchat").toFixed(3),
      prixGros: prixGros.toFixed(3),
      prixDemiGros: prixDemiGros.toFixed(3),
      prixDetail: prixVente.toFixed(3),
      tva: tva.toFixed(2),
      seuilMin: nbr(fd, "seuilMin").toFixed(3),
      emplacement: str(fd, "emplacement") || null,
      marque: str(fd, "marque") || null,
      actif: true,
    })
    .returning();
  const article = rows[0];

  if (quantite > 0 && warehouseId) {
    await db
      .insert(stock)
      .values({ articleId: article.id, warehouseId, quantite: quantite.toFixed(3) })
      .onConflictDoUpdate({
        target: [stock.articleId, stock.warehouseId],
        set: { quantite: sql`${stock.quantite} + ${quantite.toFixed(3)}`, updatedAt: new Date() },
      });
    await db.insert(stockMovements).values({
      date: todayISO(),
      type: "entree",
      articleId: article.id,
      warehouseId,
      quantite: quantite.toFixed(3),
      prixUnitaire: article.prixAchat,
      motif: "Stock initial — ajout rapide",
      documentRef: "AJOUT",
    });
  }
  await applyArticleImage(article.id, fd);
  revalidatePath("/articles");
  revalidatePath("/stock");
  redirect(withParam(`ok=article&ref=${encodeURIComponent(reference)}`));
}

/** Réinitialisation des données (administrateur) : catalogue de démonstration ou base vide. */
export async function resetDataAction(fd: FormData) {
  const { requireUser } = await import("./auth");
  const user = await requireUser();
  if (user.role !== "admin") redirect("/parametres?err=droit");
  const mode = str(fd, "mode");
  const { clearAllData, seedDemoData } = await import("./seed");
  if (mode === "vide") await clearAllData();
  else await seedDemoData();
  revalidatePath("/", "layout");
  redirect(`/parametres?ok=${mode === "vide" ? "vide" : "donnees"}`);
}
