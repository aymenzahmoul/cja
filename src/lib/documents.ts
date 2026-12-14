import { db } from "@/db";
import {
  articles,
  clients,
  documentLines,
  documentSequences,
  documents,
  payments,
  stock,
  stockMovements,
  settings as settingsTable,
} from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { computeTotals, num, r3, todayISO } from "./format";

export type NumberingMap = Record<string, { prefix: string; padding: number }>;

export const DEFAULT_PREFIX: Record<string, string> = {
  devis: "DEV",
  commande_client: "BC",
  bl: "BL",
  facture: "FAC",
  avoir: "AV",
  demande_achat: "DA",
  commande_fournisseur: "CF",
  reception: "BR",
  facture_fournisseur: "FF",
  ordre_decoupe: "OD",
};

export async function getNumbering(): Promise<NumberingMap> {
  const rows = await db.select().from(settingsTable).limit(1);
  return (rows[0]?.numbering ?? {}) as NumberingMap;
}

export async function nextNumero(type: string, dateISO = todayISO()) {
  const rules = await getNumbering();
  const rule = rules[type] ?? { prefix: DEFAULT_PREFIX[type] ?? "DOC", padding: 4 };
  const year = Number(dateISO.slice(0, 4)) || new Date().getFullYear();
  const rows = await db
    .insert(documentSequences)
    .values({ documentType: type, year, lastNumber: 1 })
    .onConflictDoUpdate({
      target: [documentSequences.documentType, documentSequences.year],
      set: { lastNumber: sql`${documentSequences.lastNumber} + 1` },
    })
    .returning();
  const n = rows[0]?.lastNumber ?? 1;
  return `${rule.prefix}-${year}-${String(n).padStart(rule.padding, "0")}`;
}

export type LinePayload = {
  articleId?: number | null;
  reference?: string | null;
  designation: string;
  unite: string;
  dimension?: string | null;
  longueur?: number | null;
  largeur?: number | null;
  nombre?: number | null;
  surMesure?: boolean;
  quantite: number;
  poids?: number;
  prixUnitaire: number;
  remisePct?: number;
  tva?: number;
};

export async function persistDocument(input: {
  type: string;
  date: string;
  dateValidite?: string | null;
  dateEcheance?: string | null;
  clientId?: number | null;
  supplierId?: number | null;
  warehouseId?: number | null;
  referenceExterne?: string | null;
  statut?: string;
  sourceDocumentId?: number | null;
  remiseGlobalePct?: number;
  timbre?: number;
  notes?: string | null;
  conditions?: string | null;
  stockApplied?: boolean;
  skipStock?: boolean;
  lines: LinePayload[];
}) {
  const lines = input.lines.filter((l) => l.designation && num(l.quantite) !== 0);
  const totals = computeTotals(
    lines.map((l) => ({ quantite: l.quantite, prixUnitaire: l.prixUnitaire, remisePct: l.remisePct ?? 0, tva: l.tva ?? 19 })),
    input.remiseGlobalePct ?? 0,
    input.timbre ?? 0,
  );
  const totalPoids = r3(lines.reduce((s, l) => s + num(l.poids), 0));
  const numero = await nextNumero(input.type, input.date);
  const rows = await db
    .insert(documents)
    .values({
      type: input.type,
      numero,
      date: input.date,
      dateValidite: input.dateValidite || null,
      dateEcheance: input.dateEcheance || null,
      clientId: input.clientId || null,
      supplierId: input.supplierId || null,
      warehouseId: input.warehouseId || null,
      referenceExterne: input.referenceExterne || null,
      statut: input.statut ?? "brouillon",
      sourceDocumentId: input.sourceDocumentId || null,
      remiseGlobalePct: String(input.remiseGlobalePct ?? 0),
      totalHt: totals.totalHt.toFixed(3),
      totalRemise: (totals.remiseLignes + totals.remiseGlobale).toFixed(3),
      totalTva: totals.totalTva.toFixed(3),
      timbre: totals.timbre.toFixed(3),
      totalTtc: totals.totalTtc.toFixed(3),
      totalPoids: totalPoids.toFixed(3),
      notes: input.notes || null,
      conditions: input.conditions || null,
      stockApplied: false,
    })
    .returning();
  const doc = rows[0];
  if (lines.length) {
    await db.insert(documentLines).values(
      lines.map((l, idx) => {
        const base = num(l.quantite) * num(l.prixUnitaire);
        const net = base * (1 - Math.min(100, Math.max(0, num(l.remisePct))) / 100);
        return {
          documentId: doc.id,
          position: idx + 1,
          articleId: l.articleId || null,
          reference: l.reference || null,
          designation: l.designation,
          unite: l.unite || "piece",
          dimension: l.dimension || null,
          longueur: l.longueur != null ? String(l.longueur) : null,
          largeur: l.largeur != null ? String(l.largeur) : null,
          nombre: l.nombre != null ? String(l.nombre) : String(l.quantite),
          surMesure: Boolean(l.surMesure),
          quantite: num(l.quantite).toFixed(3),
          poids: num(l.poids).toFixed(3),
          prixUnitaire: num(l.prixUnitaire).toFixed(3),
          remisePct: num(l.remisePct).toFixed(2),
          tva: num(l.tva ?? 19).toFixed(2),
          totalHt: net.toFixed(3),
        };
      }),
    );
  }
  const validated = (input.statut ?? "brouillon") !== "brouillon";
  if (validated && !input.skipStock && ["bl", "facture", "reception", "avoir"].includes(input.type)) {
    await applyStockToDocument(doc.id);
  }
  return doc;
}

async function changeStock(articleId: number, warehouseId: number, delta: number) {
  await db
    .insert(stock)
    .values({ articleId, warehouseId, quantite: delta.toFixed(3) })
    .onConflictDoUpdate({
      target: [stock.articleId, stock.warehouseId],
      set: { quantite: sql`${stock.quantite} + ${delta.toFixed(3)}`, updatedAt: new Date() },
    });
}

/** Applique l'impact stock d'un document (une seule fois). */
export async function applyStockToDocument(documentId: number) {
  const rows = await db.select().from(documents).where(eq(documents.id, documentId)).limit(1);
  const doc = rows[0];
  if (!doc || doc.stockApplied) return false;
  if (!["bl", "facture", "reception", "avoir"].includes(doc.type)) return false;
  const lines = await db.select().from(documentLines).where(eq(documentLines.documentId, documentId));
  const warehouseId = doc.warehouseId ?? 1;
  const isEntry = doc.type === "reception" || doc.type === "avoir";
  for (const l of lines) {
    if (!l.articleId) continue;
    const q = num(l.quantite);
    if (q === 0) continue;
    if (isEntry) {
      await changeStock(l.articleId, warehouseId, q);
      await db.insert(stockMovements).values({
        date: doc.date,
        type: doc.type === "avoir" ? "entree" : "entree",
        articleId: l.articleId,
        warehouseId,
        quantite: q.toFixed(3),
        prixUnitaire: l.prixUnitaire,
        motif: doc.type === "avoir" ? `Retour client — avoir ${doc.numero}` : `Réception fournisseur — ${doc.numero}`,
        documentRef: doc.numero,
      });
    } else {
      await changeStock(l.articleId, warehouseId, -q);
      await db.insert(stockMovements).values({
        date: doc.date,
        type: "sortie",
        articleId: l.articleId,
        warehouseId,
        quantite: (-q).toFixed(3),
        prixUnitaire: l.prixUnitaire,
        motif: `Sortie ${doc.type === "bl" ? "livraison" : "vente"} — ${doc.numero}`,
        documentRef: doc.numero,
      });
    }
  }
  await db.update(documents).set({ stockApplied: true }).where(eq(documents.id, documentId));
  return true;
}

export async function refreshPaymentStatus(documentId: number) {
  const pays = await db.select().from(payments).where(eq(payments.documentId, documentId));
  const rows = await db.select().from(documents).where(eq(documents.id, documentId)).limit(1);
  const doc = rows[0];
  if (!doc) return;
  const totalPaye = r3(pays.reduce((s, p) => s + num(p.montant), 0));
  const ttc = num(doc.totalTtc);
  let statut = doc.statut;
  if (["facture", "facture_fournisseur"].includes(doc.type) && doc.statut !== "annule") {
    if (totalPaye >= ttc - 0.001) statut = "payee";
    else if (totalPaye > 0) statut = "partiellement_payee";
    else statut = doc.type === "facture" ? "emise" : "emise";
  }
  await db.update(documents).set({ totalPaye: totalPaye.toFixed(3), statut }).where(eq(documents.id, documentId));
}

export async function resolveArticlePriceLevel(articleId: number, level: string) {
  const rows = await db.select().from(articles).where(eq(articles.id, articleId)).limit(1);
  const a = rows[0];
  if (!a) return { prix: 0, tva: 19 };
  const prix = level === "gros" ? num(a.prixGros) : level === "detail" ? num(a.prixDetail) : num(a.prixDemiGros);
  return { prix, tva: num(a.tva) };
}

export async function documentExistsForClient(clientId: number) {
  const rows = await db
    .select({ id: documents.id })
    .from(documents)
    .where(and(eq(documents.clientId, clientId), eq(documents.type, "facture")))
    .limit(1);
  return rows.length > 0;
}

/* ------------------------------------------------------------------------- */
/* Conversion de documents (utilisée par le backend REST)                     */
/* ------------------------------------------------------------------------- */

const PURCHASE_TYPES = ["demande_achat", "commande_fournisseur", "reception", "facture_fournisseur"];

export async function convertDocumentById(sourceId: number, target: string) {
  const src = (await db.select().from(documents).where(eq(documents.id, sourceId)).limit(1))[0];
  if (!src) throw new Error("Document source introuvable.");
  const allowed: Record<string, string[]> = {
    devis: ["commande_client", "facture", "bl"],
    commande_client: ["bl", "facture"],
    bl: ["facture"],
    facture: ["avoir"],
    demande_achat: ["commande_fournisseur"],
    commande_fournisseur: ["reception"],
    reception: ["facture_fournisseur"],
    avoir: [],
  };
  if (!(allowed[src.type] ?? []).includes(target)) {
    throw new Error(`Conversion ${src.type} → ${target} invalide.`);
  }
  const lines = await db.select().from(documentLines).where(eq(documentLines.documentId, sourceId));
  if (!lines.length) throw new Error("Le document source ne contient aucune ligne.");
  const today = todayISO();
  const isPurchase = PURCHASE_TYPES.includes(target);
  const isInvoice = ["facture", "avoir", "facture_fournisseur"].includes(target);
  const settingsRow = (await db.select().from(settingsTable).limit(1))[0];
  const client = src.clientId ? (await db.select().from(clients).where(eq(clients.id, src.clientId)).limit(1))[0] : null;
  const statut =
    target === "commande_client" || target === "commande_fournisseur" || target === "avoir"
      ? "valide"
      : target === "bl"
        ? "livre"
        : target === "reception"
          ? "receptionne"
          : "emise";
  const echeance = isInvoice
    ? new Date(Date.now() + ((client?.conditionsPaiement ?? settingsRow?.paymentTermsDays ?? 30) * 86400000)).toISOString().slice(0, 10)
    : null;

  const doc = await persistDocument({
    type: target,
    date: today,
    dateEcheance: echeance,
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
  if (src.type === "bl" || src.type === "reception") {
    await db.update(documents).set({ stockApplied: true }).where(eq(documents.id, doc.id));
  }
  if (src.type === "devis") {
    await db.update(documents).set({ statut: "valide" }).where(eq(documents.id, src.id));
  }
  return { doc, source: src };
}
