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
  settings,
  stock,
  stockMovements,
  suppliers,
  warehouses,
} from "@/db/schema";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { num, r3 } from "./format";

export const VENTE_TYPES = ["devis", "commande_client", "bl", "facture", "avoir"];
export const ACHAT_TYPES = ["demande_achat", "commande_fournisseur", "reception", "facture_fournisseur"];

export async function getSettings() {
  const rows = await db.select().from(settings).limit(1);
  if (rows.length) return rows[0];
  const inserted = await db.insert(settings).values({ id: 1 }).returning();
  return inserted[0];
}

export const getWarehouses = () => db.select().from(warehouses).orderBy(asc(warehouses.id));
export const getArticles = () => db.select().from(articles).orderBy(asc(articles.serie), asc(articles.reference));
export const getClients = () => db.select().from(clients).orderBy(asc(clients.raisonSociale));
export const getSuppliers = () => db.select().from(suppliers).orderBy(asc(suppliers.raisonSociale));
export const getPayments = () =>
  db
    .select({ payment: payments, clientName: clients.raisonSociale, supplierName: suppliers.raisonSociale, docNumero: documents.numero })
    .from(payments)
    .leftJoin(clients, eq(payments.clientId, clients.id))
    .leftJoin(suppliers, eq(payments.supplierId, suppliers.id))
    .leftJoin(documents, eq(payments.documentId, documents.id))
    .orderBy(desc(payments.date), desc(payments.id));

export async function getDocuments() {
  const rows = await db
    .select({
      doc: documents,
      clientName: clients.raisonSociale,
      supplierName: suppliers.raisonSociale,
    })
    .from(documents)
    .leftJoin(clients, eq(documents.clientId, clients.id))
    .leftJoin(suppliers, eq(documents.supplierId, suppliers.id))
    .orderBy(desc(documents.date), desc(documents.id));
  return rows.map((r) => ({ ...r.doc, clientName: r.clientName, supplierName: r.supplierName }));
}

export type DocSummary = Awaited<ReturnType<typeof getDocuments>>[number];

export async function getDocumentsByType(types: string[]) {
  const all = await getDocuments();
  return all.filter((d) => types.includes(d.type));
}

export async function getDocumentDetail(id: number) {
  const rows = await db
    .select({ doc: documents, client: clients, supplier: suppliers })
    .from(documents)
    .leftJoin(clients, eq(documents.clientId, clients.id))
    .leftJoin(suppliers, eq(documents.supplierId, suppliers.id))
    .where(eq(documents.id, id))
    .limit(1);
  if (!rows.length) return null;
  const doc = rows[0].doc;
  const lines = await db
    .select()
    .from(documentLines)
    .where(eq(documentLines.documentId, id))
    .orderBy(asc(documentLines.position));
  const related = await db
    .select()
    .from(documents)
    .where(eq(documents.sourceDocumentId, id))
    .orderBy(asc(documents.id));
  const parents = doc.sourceDocumentId
    ? await db.select().from(documents).where(eq(documents.id, doc.sourceDocumentId)).limit(1)
    : [];
  const pays = await db.select().from(payments).where(eq(payments.documentId, id)).orderBy(desc(payments.date));
  const warehouse = doc.warehouseId
    ? (await db.select().from(warehouses).where(eq(warehouses.id, doc.warehouseId)).limit(1))[0]
    : null;
  return {
    doc,
    client: rows[0].client,
    supplier: rows[0].supplier,
    lines,
    related,
    parent: parents[0] ?? null,
    payments: pays,
    warehouse,
  };
}

/* ----------------------------- Soldes / stats ----------------------------- */

export async function getClientStats() {
  const docs = await db.select().from(documents).where(inArray(documents.type, ["facture", "avoir", "devis"]));
  const pays = await db.select().from(payments).where(eq(payments.sens, "encaissement"));
  const map = new Map<
    number,
    { caHt: number; caTtc: number; avoirs: number; encaisse: number; solde: number; nbFactures: number; devisMontant: number }
  >();
  const ensure = (id: number) => {
    if (!map.has(id))
      map.set(id, { caHt: 0, caTtc: 0, avoirs: 0, encaisse: 0, solde: 0, nbFactures: 0, devisMontant: 0 });
    return map.get(id)!;
  };
  for (const d of docs) {
    if (!d.clientId) continue;
    const row = ensure(d.clientId);
    if (d.type === "facture" && d.statut !== "annule") {
      row.caHt += num(d.totalHt);
      row.caTtc += num(d.totalTtc);
      row.nbFactures += 1;
    } else if (d.type === "avoir" && d.statut !== "annule") {
      row.avoirs += num(d.totalTtc);
    } else if (d.type === "devis") {
      row.devisMontant += num(d.totalTtc);
    }
  }
  for (const p of pays) {
    if (!p.clientId) continue;
    ensure(p.clientId).encaisse += num(p.montant);
  }
  for (const [, v] of map) v.solde = r3(v.caTtc - v.avoirs - v.encaisse);
  return map;
}

export async function getSupplierStats() {
  const docs = await db.select().from(documents).where(inArray(documents.type, ["facture_fournisseur"]));
  const pays = await db.select().from(payments).where(eq(payments.sens, "decaissement"));
  const map = new Map<number, { achats: number; paye: number; solde: number; nb: number }>();
  const ensure = (id: number) => {
    if (!map.has(id)) map.set(id, { achats: 0, paye: 0, solde: 0, nb: 0 });
    return map.get(id)!;
  };
  for (const d of docs) {
    if (!d.supplierId || d.statut === "annule") continue;
    const row = ensure(d.supplierId);
    row.achats += num(d.totalTtc);
    row.nb += 1;
  }
  for (const p of pays) {
    if (!p.supplierId) continue;
    ensure(p.supplierId).paye += num(p.montant);
  }
  for (const [, v] of map) v.solde = r3(v.achats - v.paye);
  return map;
}

/* ---------------------------------- Stock --------------------------------- */

export async function getStockOverview() {
  const [arts, whs, stockRows] = await Promise.all([getArticles(), getWarehouses(), db.select().from(stock)]);
  const rows = [] as {
    articleId: number;
    reference: string;
    designation: string;
    famille: string;
    serie: string | null;
    imageUrl: string | null;
    longueurStandard: number;
    unite: string;
    seuilMin: number;
    prixAchat: number;
    warehouses: { id: number; nom: string; code: string; quantite: number }[];
    total: number;
    valeur: number;
  }[];
  const byArticle = new Map<number, { id: number; nom: string; code: string; quantite: number }[]>();
  for (const s of stockRows) {
    const arr = byArticle.get(s.articleId) ?? [];
    const w = whs.find((x) => x.id === s.warehouseId);
    arr.push({ id: s.warehouseId, nom: w?.nom ?? "—", code: w?.code ?? "—", quantite: num(s.quantite) });
    byArticle.set(s.articleId, arr);
  }
  for (const a of arts) {
    const per = whs.map((w) => {
      const found = (byArticle.get(a.id) ?? []).find((x) => x.id === w.id);
      return { id: w.id, nom: w.nom, code: w.code, quantite: found?.quantite ?? 0 };
    });
    const total = per.reduce((s, x) => s + x.quantite, 0);
    rows.push({
      articleId: a.id,
      reference: a.reference,
      designation: a.designation,
      famille: a.famille,
      serie: a.serie,
      imageUrl: a.imageUrl,
      longueurStandard: num(a.longueurStandard),
      unite: a.unite,
      seuilMin: num(a.seuilMin),
      prixAchat: num(a.prixAchat),
      warehouses: per,
      total: r3(total),
      valeur: r3(total * num(a.prixAchat)),
    });
  }
  return { rows, warehouses: whs };
}

export async function getStockAlerts() {
  const { rows } = await getStockOverview();
  return rows
    .filter((r) => r.total <= r.seuilMin)
    .map((r) => ({ ...r, suggestion: r3(Math.max(r.seuilMin * 2 - r.total, r.seuilMin)) }))
    .sort((a, b) => a.total - b.total);
}

export const getOffcuts = () =>
  db
    .select({ offcut: offcuts, reference: articles.reference, designation: articles.designation, warehouse: warehouses.nom })
    .from(offcuts)
    .leftJoin(articles, eq(offcuts.articleId, articles.id))
    .leftJoin(warehouses, eq(offcuts.warehouseId, warehouses.id))
    .orderBy(desc(offcuts.createdAt));

export const getMovements = (limit = 60) =>
  db
    .select({
      movement: stockMovements,
      reference: articles.reference,
      designation: articles.designation,
      warehouse: warehouses.nom,
      unite: articles.unite,
    })
    .from(stockMovements)
    .leftJoin(articles, eq(stockMovements.articleId, articles.id))
    .leftJoin(warehouses, eq(stockMovements.warehouseId, warehouses.id))
    .orderBy(desc(stockMovements.date), desc(stockMovements.id))
    .limit(limit);

export const getInventorySessions = () =>
  db
    .select({ session: inventorySessions, warehouse: warehouses.nom })
    .from(inventorySessions)
    .leftJoin(warehouses, eq(inventorySessions.warehouseId, warehouses.id))
    .orderBy(desc(inventorySessions.date));

export const getInventoryLines = (sessionId: number) =>
  db
    .select({ line: inventoryLines, reference: articles.reference, designation: articles.designation, unite: articles.unite })
    .from(inventoryLines)
    .leftJoin(articles, eq(inventoryLines.articleId, articles.id))
    .where(eq(inventoryLines.sessionId, sessionId));

/* -------------------------------- Découpe -------------------------------- */

export async function getCutOrders() {
  const rows = await db
    .select({ order: cutOrders, reference: articles.reference, designation: articles.designation, clientName: clients.raisonSociale })
    .from(cutOrders)
    .leftJoin(articles, eq(cutOrders.articleId, articles.id))
    .leftJoin(clients, eq(cutOrders.clientId, clients.id))
    .orderBy(desc(cutOrders.date), desc(cutOrders.id));
  const ids = rows.map((r) => r.order.id);
  const pieces = ids.length ? await db.select().from(cutPieces).where(inArray(cutPieces.cutOrderId, ids)) : [];
  return rows.map((r) => ({ ...r.order, articleRef: r.reference, articleName: r.designation, clientName: r.clientName, pieces: pieces.filter((p) => p.cutOrderId === r.order.id) }));
}

export async function getCutOrder(id: number) {
  const rows = await getCutOrders();
  return rows.find((r) => r.id === id) ?? null;
}

export async function getPriceHistory(articleId: number) {
  return db
    .select()
    .from(priceHistory)
    .where(eq(priceHistory.articleId, articleId))
    .orderBy(desc(priceHistory.createdAt));
}

export async function getArticleMovements(articleId: number) {
  return db
    .select({ movement: stockMovements, warehouse: warehouses.nom })
    .from(stockMovements)
    .leftJoin(warehouses, eq(stockMovements.warehouseId, warehouses.id))
    .where(eq(stockMovements.articleId, articleId))
    .orderBy(desc(stockMovements.date), desc(stockMovements.id))
    .limit(20);
}

/* ------------------------------- Tableau de bord -------------------------- */

export async function getDashboard() {
  const [docs, pays, stockData, alerts, cutList, settingsRow] = await Promise.all([
    getDocuments(),
    getPayments(),
    getStockOverview(),
    getStockAlerts(),
    getCutOrders(),
    getSettings(),
  ]);
  const year = new Date().getFullYear();
  const factures = docs.filter((d) => d.type === "facture" && d.statut !== "annule");
  const facturesAnnee = factures.filter((d) => d.date.startsWith(String(year)));
  const caHt = r3(facturesAnnee.reduce((s, d) => s + num(d.totalHt), 0));
  const caTtc = r3(facturesAnnee.reduce((s, d) => s + num(d.totalTtc), 0));
  const tvaCollectee = r3(facturesAnnee.reduce((s, d) => s + num(d.totalTva), 0));
  const avoirs = docs.filter((d) => d.type === "avoir" && d.statut !== "annule");
  const encaisse = r3(
    pays.filter((p) => p.payment.sens === "encaissement" && p.payment.date.startsWith(String(year))).reduce((s, p) => s + num(p.payment.montant), 0),
  );
  const decaisse = r3(
    pays.filter((p) => p.payment.sens === "decaissement" && p.payment.date.startsWith(String(year))).reduce((s, p) => s + num(p.payment.montant), 0),
  );
  const creances = r3(
    factures.reduce((s, d) => s + num(d.totalTtc) - num(d.totalPaye), 0) -
      avoirs.reduce((s, d) => s + num(d.totalTtc), 0),
  );
  const achatsFourn = docs.filter((d) => d.type === "facture_fournisseur");
  const dettes = r3(achatsFourn.reduce((s, d) => s + num(d.totalTtc) - num(d.totalPaye), 0));
  const valeurStock = r3(stockData.rows.reduce((s, r) => s + r.valeur, 0));
  const stockUnites = r3(stockData.rows.reduce((s, r) => s + r.total, 0));

  const months: { key: string; label: string; ca: number; encaisse: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    const key = d.toISOString().slice(0, 7);
    months.push({
      key,
      label: d.toLocaleDateString("fr-FR", { month: "short" }),
      ca: r3(factures.filter((f) => f.date.startsWith(key)).reduce((s, f) => s + num(f.totalTtc), 0)),
      encaisse: r3(
        pays
          .filter((p) => p.payment.sens === "encaissement" && p.payment.date.startsWith(key))
          .reduce((s, p) => s + num(p.payment.montant), 0),
      ),
    });
  }

  const now = new Date().toISOString().slice(0, 10);
  const impayes = factures
    .filter((d) => num(d.totalTtc) - num(d.totalPaye) > 0.001)
    .map((d) => ({ ...d, retard: d.dateEcheance ? Math.floor((new Date(now).getTime() - new Date(d.dateEcheance).getTime()) / 86400000) : 0 }))
    .sort((a, b) => b.retard - a.retard);

  return {
    year,
    settings: settingsRow,
    caHt,
    caTtc,
    tvaCollectee,
    encaisse,
    decaisse,
    creances,
    dettes,
    valeurStock,
    stockUnites,
    alertes: alerts,
    impayes,
    months,
    devisEnCours: docs.filter((d) => d.type === "devis" && ["brouillon", "envoye"].includes(d.statut)),
    recentDocs: docs.slice(0, 8),
    cutList: cutList.slice(0, 5),
    clientsActifs: new Set(factures.map((f) => f.clientId).filter(Boolean)).size,
    nbFactures: factures.length,
    topClients: Object.entries(
      factures.reduce<Record<string, { name: string; total: number; count: number }>>((acc, f) => {
        const key = String(f.clientId ?? 0);
        acc[key] = acc[key] ?? { name: f.clientName ?? "Client comptant", total: 0, count: 0 };
        acc[key].total += num(f.totalTtc);
        acc[key].count += 1;
        return acc;
      }, {}),
    )
      .map(([id, v]) => ({ id: Number(id), ...v }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5),
    stockData,
  };
}

export async function getClientDetail(id: number) {
  const [clientRows, allDocs, pays] = await Promise.all([
    db.select().from(clients).where(eq(clients.id, id)).limit(1),
    getDocuments(),
    db.select().from(payments).where(eq(payments.clientId, id)).orderBy(desc(payments.date)),
  ]);
  const client = clientRows[0];
  if (!client) return null;
  const clientDocs = allDocs.filter((d) => d.clientId === id);
  const factures = clientDocs.filter((d) => d.type === "facture" && d.statut !== "annule");
  const avoirs = clientDocs.filter((d) => d.type === "avoir" && d.statut !== "annule");
  const caTtc = r3(factures.reduce((s, d) => s + num(d.totalTtc), 0));
  const encaisse = r3(pays.filter((p) => p.sens === "encaissement").reduce((s, p) => s + num(p.montant), 0));
  const derniereCommande = clientDocs[0]?.date ?? null;
  const topArticles = await db
    .select({ reference: articles.reference, designation: documentLines.designation, quantite: sql<string>`sum(${documentLines.quantite})`, total: sql<string>`sum(${documentLines.totalHt})` })
    .from(documentLines)
    .innerJoin(documents, eq(documentLines.documentId, documents.id))
    .leftJoin(articles, eq(documentLines.articleId, articles.id))
    .where(and(eq(documents.clientId, id), inArray(documents.type, ["facture", "bl"])))
    .groupBy(articles.reference, documentLines.designation)
    .orderBy(desc(sql`sum(${documentLines.totalHt})`))
    .limit(6);
  return {
    client,
    documents: clientDocs,
    payments: pays,
    caTtc,
    encaisse,
    solde: r3(caTtc - avoirs.reduce((s, d) => s + num(d.totalTtc), 0) - encaisse),
    avoirs: r3(avoirs.reduce((s, d) => s + num(d.totalTtc), 0)),
    derniereCommande,
    topArticles,
  };
}

export async function getSupplierDetail(id: number) {
  const rows = await db.select().from(suppliers).where(eq(suppliers.id, id)).limit(1);
  const supplier = rows[0];
  if (!supplier) return null;
  const allDocs = await getDocuments();
  const supplierDocs = allDocs.filter((d) => d.supplierId === id);
  const factures = supplierDocs.filter((d) => d.type === "facture_fournisseur" && d.statut !== "annule");
  const pays = await db.select().from(payments).where(eq(payments.supplierId, id)).orderBy(desc(payments.date));
  const achats = r3(factures.reduce((s, d) => s + num(d.totalTtc), 0));
  const paye = r3(pays.filter((p) => p.sens === "decaissement").reduce((s, p) => s + num(p.montant), 0));
  return { supplier, documents: supplierDocs, payments: pays, achats, paye, solde: r3(achats - paye) };
}

export async function getAccountingJournal(kind: "ventes" | "achats" | "tresorerie") {
  const [docs, pays] = await Promise.all([getDocuments(), getPayments()]);
  if (kind === "tresorerie") {
    return {
      title: "Journal de trésorerie",
      columns: ["Date", "Pièce", "Libellé", "Compte", "Débit", "Crédit"],
      rows: pays.map((p) => {
        const sensE = p.payment.sens === "encaissement";
        return {
          date: p.payment.date,
          piece: p.payment.reference ?? `REG-${p.payment.id}`,
          libelle: `${sensE ? "Encaissement" : "Décaissement"} ${p.clientName ?? p.supplierName ?? ""} — ${p.payment.mode}${p.docNumero ? ` (${p.docNumero})` : ""}`,
          compte: sensE ? "512 Banque / 532 Caisse" : "401 Fournisseurs",
          debit: sensE ? num(p.payment.montant) : 0,
          credit: sensE ? 0 : num(p.payment.montant),
          ref: p.docNumero ?? "",
        };
      }),
    };
  }
  if (kind === "achats") {
    return {
      title: "Journal des achats",
      columns: ["Date", "Pièce", "Libellé", "Compte", "Débit", "Crédit"],
      rows: docs
        .filter((d) => ["facture_fournisseur", "reception"].includes(d.type))
        .map((d) => ({
          date: d.date,
          piece: d.numero,
          libelle: `${d.type === "facture_fournisseur" ? "Facture fournisseur" : "Réception"} ${d.supplierName ?? ""}`,
          compte: d.type === "facture_fournisseur" ? "607 Achats de marchandises" : "31 Stocks",
          debit: num(d.totalHt),
          credit: 0,
          ref: d.numero,
        })),
    };
  }
  const rows = [] as { date: string; piece: string; libelle: string; compte: string; debit: number; credit: number; ref: string }[];
  for (const d of docs.filter((x) => ["facture", "avoir"].includes(x.type) && x.statut !== "annule")) {
    const sign = d.type === "avoir" ? -1 : 1;
    rows.push({
      date: d.date,
      piece: d.numero,
      libelle: `${d.type === "avoir" ? "Avoir" : "Facture"} ${d.clientName ?? ""}`,
      compte: "411 Clients",
      debit: sign * (num(d.totalTtc) - num(d.totalTva) - num(d.timbre)),
      credit: 0,
      ref: d.numero,
    });
    rows.push({
      date: d.date,
      piece: d.numero,
      libelle: `TVA collectée ${d.numero}`,
      compte: "4361 TVA collectée",
      debit: 0,
      credit: sign * (num(d.totalTva) + num(d.timbre)),
      ref: d.numero,
    });
  }
  return { title: "Journal des ventes", columns: ["Date", "Pièce", "Libellé", "Compte", "Débit", "Crédit"], rows };
}

/* --------------------------- Relances & recouvrement ---------------------- */

export type ReceivableRow = {
  id: number;
  numero: string;
  date: string;
  dateEcheance: string | null;
  totalTtc: number;
  totalPaye: number;
  rest: number;
  retard: number;
  clientId: number | null;
  clientName: string;
  statut: string;
};

export async function getReceivables() {
  const rows = await db
    .select({
      doc: documents,
      clientName: clients.raisonSociale,
      categorie: clients.categorie,
      telephone: clients.telephone,
      email: clients.email,
      conditions: clients.conditionsPaiement,
      plafond: clients.plafondCredit,
    })
    .from(documents)
    .leftJoin(clients, eq(documents.clientId, clients.id))
    .where(inArray(documents.type, ["facture", "avoir"]));
  const pays = await db.select().from(payments).where(eq(payments.sens, "encaissement"));
  const now = new Date().toISOString().slice(0, 10);

  const invoices: ReceivableRow[] = rows
    .filter((r) => r.doc.type === "facture" && r.doc.statut !== "annule")
    .map((r) => {
      const total = num(r.doc.totalTtc);
      const paye = num(r.doc.totalPaye);
      const rest = r3(total - paye);
      const retard = r.doc.dateEcheance
        ? Math.floor((new Date(`${now}T12:00:00`).getTime() - new Date(`${r.doc.dateEcheance}T12:00:00`).getTime()) / 86400000)
        : 0;
      return {
        id: r.doc.id, numero: r.doc.numero, date: r.doc.date, dateEcheance: r.doc.dateEcheance,
        totalTtc: total, totalPaye: paye, rest, retard,
        clientId: r.doc.clientId, clientName: r.clientName ?? "Client comptant", statut: r.doc.statut,
      };
    })
    .filter((r) => r.rest > 0.001)
    .sort((a, b) => b.retard - a.retard || b.rest - a.rest);

  const avoirs = new Map<number, number>();
  for (const r of rows) {
    if (r.doc.type === "avoir" && r.doc.clientId && r.doc.statut !== "annule") {
      avoirs.set(r.doc.clientId, (avoirs.get(r.doc.clientId) ?? 0) + num(r.doc.totalTtc));
    }
  }
  const byClient = new Map<number, {
    clientId: number; name: string; categorie: string; telephone: string | null; email: string | null;
    conditions: number; plafond: number; total: number; paye: number; rest: number;
    b0: number; b30: number; b60: number; b90: number; maxRetard: number; nb: number; encaisse: number;
  }>();
  for (const inv of invoices) {
    if (!inv.clientId) continue;
    const src = rows.find((r) => r.doc.clientId === inv.clientId);
    const entry = byClient.get(inv.clientId) ?? {
      clientId: inv.clientId, name: inv.clientName, categorie: src?.categorie ?? "particulier",
      telephone: src?.telephone ?? null, email: src?.email ?? null,
      conditions: src?.conditions ?? 30, plafond: num(src?.plafond ?? 0),
      total: 0, paye: 0, rest: 0, b0: 0, b30: 0, b60: 0, b90: 0, maxRetard: 0, nb: 0,
      encaisse: pays.filter((p) => p.clientId === inv.clientId).reduce((s, p) => s + num(p.montant), 0),
    };
    entry.total += inv.totalTtc;
    entry.paye += inv.totalPaye;
    entry.rest += inv.rest;
    entry.nb += 1;
    entry.maxRetard = Math.max(entry.maxRetard, inv.retard);
    if (inv.retard <= 0) entry.b0 += inv.rest;
    else if (inv.retard <= 30) entry.b30 += inv.rest;
    else if (inv.retard <= 60) entry.b60 += inv.rest;
    else entry.b90 += inv.rest;
    byClient.set(inv.clientId, entry);
  }
  const clientsAgg = [...byClient.values()]
    .map((c) => ({ ...c, avoirs: avoirs.get(c.clientId) ?? 0, encaisse: r3(c.encaisse) }))
    .sort((a, b) => b.rest - a.rest);
  const totalRest = r3(clientsAgg.reduce((s, c) => s + c.rest, 0));
  const totalRetard = r3(invoices.filter((i) => i.retard > 0).reduce((s, i) => s + i.rest, 0));
  return {
    invoices,
    clients: clientsAgg,
    totalRest,
    totalRetard,
    totalEchu90: r3(invoices.filter((i) => i.retard > 60).reduce((s, i) => s + i.rest, 0)),
    nbEnRetard: invoices.filter((i) => i.retard > 0).length,
    facturesOuvertes: invoices.length,
    pays,
  };
}

/* ------------------------------- Analyses -------------------------------- */

export async function getAnalytics() {
  const [docs, pays, arts, stockData] = await Promise.all([
    db.select({ doc: documents, clientName: clients.raisonSociale, supplierName: suppliers.raisonSociale })
      .from(documents)
      .leftJoin(clients, eq(documents.clientId, clients.id))
      .leftJoin(suppliers, eq(documents.supplierId, suppliers.id)),
    db.select().from(payments),
    db.select().from(articles),
    getStockOverview(),
  ]);
  const lines = await db.select().from(documentLines);
  const docType = new Map(docs.map((d) => [d.doc.id, d.doc.type]));
  const docDate = new Map(docs.map((d) => [d.doc.id, d.doc.date]));
  const artMap = new Map(arts.map((a) => [a.id, a]));

  const monthly: { key: string; label: string; ventes: number; achats: number; encaisse: number; marge: number }[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    const key = d.toISOString().slice(0, 7);
    const ventes = docs
      .filter((x) => x.doc.type === "facture" && x.doc.date.startsWith(key) && x.doc.statut !== "annule")
      .reduce((s, x) => s + num(x.doc.totalHt), 0);
    const achats = docs
      .filter((x) => x.doc.type === "facture_fournisseur" && x.doc.date.startsWith(key) && x.doc.statut !== "annule")
      .reduce((s, x) => s + num(x.doc.totalHt), 0);
    const encaisse = pays.filter((p) => p.sens === "encaissement" && p.date.startsWith(key)).reduce((s, p) => s + num(p.montant), 0);
    monthly.push({ key, label: d.toLocaleDateString("fr-FR", { month: "short" }), ventes: r3(ventes), achats: r3(achats), encaisse: r3(encaisse), marge: 0 });
  }

  const familles = new Map<string, { famille: string; caHt: number; cout: number; marge: number; quantite: number; lignes: number }>();
  const articlesAgg = new Map<number, { id: number; reference: string; designation: string; famille: string; quantite: number; caHt: number; cout: number }>();
  let totalCout = 0;
  for (const l of lines) {
    const type = docType.get(l.documentId);
    if (!type || !["facture", "avoir"].includes(type)) continue;
    if (!l.articleId) continue;
    const a = artMap.get(l.articleId);
    if (!a) continue;
    const sign = type === "avoir" ? -1 : 1;
    const ca = sign * num(l.totalHt);
    const cout = sign * num(l.quantite) * num(a.prixAchat);
    totalCout += cout;
    const f = familles.get(a.famille) ?? { famille: a.famille, caHt: 0, cout: 0, marge: 0, quantite: 0, lignes: 0 };
    f.caHt += ca; f.cout += cout; f.quantite += sign * num(l.quantite); f.lignes += 1;
    familles.set(a.famille, f);
    const ar = articlesAgg.get(a.id) ?? { id: a.id, reference: a.reference, designation: a.designation, famille: a.famille, quantite: 0, caHt: 0, cout: 0 };
    ar.quantite += sign * num(l.quantite); ar.caHt += ca; ar.cout += cout;
    articlesAgg.set(a.id, ar);
  }
  const famillesArr = [...familles.values()].map((f) => ({ ...f, caHt: r3(f.caHt), cout: r3(f.cout), marge: r3(f.caHt - f.cout), tauxMarge: f.caHt > 0 ? r3(((f.caHt - f.cout) / f.caHt) * 100) : 0 })).sort((a, b) => b.caHt - a.caHt);
  const topArticles = [...articlesAgg.values()].map((a) => ({ ...a, caHt: r3(a.caHt), marge: r3(a.caHt - a.cout), tauxMarge: a.caHt > 0 ? r3(((a.caHt - a.cout) / a.caHt) * 100) : 0 })).sort((a, b) => b.caHt - a.caHt).slice(0, 12);

  const clientsAgg = new Map<number, { id: number; name: string; caHt: number; count: number }>();
  for (const d of docs) {
    if (d.doc.type !== "facture" || !d.doc.clientId || d.doc.statut === "annule") continue;
    const c = clientsAgg.get(d.doc.clientId) ?? { id: d.doc.clientId, name: d.clientName ?? "—", caHt: 0, count: 0 };
    c.caHt += num(d.doc.totalHt); c.count += 1;
    clientsAgg.set(d.doc.clientId, c);
  }
  const topClients = [...clientsAgg.values()].map((c) => ({ ...c, caHt: r3(c.caHt) })).sort((a, b) => b.caHt - a.caHt).slice(0, 10);

  const supplierAgg = new Map<number, { id: number; name: string; total: number; count: number }>();
  for (const d of docs) {
    if (d.doc.type !== "facture_fournisseur" || !d.doc.supplierId || d.doc.statut === "annule") continue;
    const s = supplierAgg.get(d.doc.supplierId) ?? { id: d.doc.supplierId, name: d.supplierName ?? "—", total: 0, count: 0 };
    s.total += num(d.doc.totalTtc); s.count += 1;
    supplierAgg.set(d.doc.supplierId, s);
  }
  const topSuppliers = [...supplierAgg.values()].map((s) => ({ ...s, total: r3(s.total) })).sort((a, b) => b.total - a.total);

  const devis = docs.filter((d) => d.doc.type === "devis");
  const devisGagnes = devis.filter((d) => d.doc.statut === "valide");
  const modes = new Map<string, number>();
  for (const p of pays) modes.set(p.mode, (modes.get(p.mode) ?? 0) + num(p.montant));

  const ventesHt = docs.filter((d) => d.doc.type === "facture" && d.doc.statut !== "annule").reduce((s, d) => s + num(d.doc.totalHt), 0);
  const avoirsHt = docs.filter((d) => d.doc.type === "avoir" && d.doc.statut !== "annule").reduce((s, d) => s + num(d.doc.totalHt), 0);
  const achatsHt = docs.filter((d) => d.doc.type === "facture_fournisseur" && d.doc.statut !== "annule").reduce((s, d) => s + num(d.doc.totalHt), 0);

  return {
    monthly: monthly.map((m) => ({ ...m, marge: r3(m.ventes - m.achats) })),
    familles: famillesArr,
    topArticles,
    topClients,
    topSuppliers,
    stockByFamille: Object.entries(
      stockData.rows.reduce<Record<string, number>>((acc, r) => {
        acc[r.famille] = (acc[r.famille] ?? 0) + r.valeur;
        return acc;
      }, {}),
    ).map(([famille, valeur]) => ({ famille, valeur: r3(valeur) })).sort((a, b) => b.valeur - a.valeur),
    devisTotal: devis.length,
    devisGagnes: devisGagnes.length,
    devisMontant: r3(devis.reduce((s, d) => s + num(d.doc.totalTtc), 0)),
    tauxConversion: devis.length ? r3((devisGagnes.length / devis.length) * 100) : 0,
    modes: [...modes.entries()].map(([mode, montant]) => ({ mode, montant: r3(montant) })).sort((a, b) => b.montant - a.montant),
    ventesHt: r3(ventesHt),
    avoirsHt: r3(avoirsHt),
    achatsHt: r3(achatsHt),
    margeBrute: r3(ventesHt - avoirsHt - totalCout),
    tauxMarge: ventesHt - avoirsHt > 0 ? r3(((ventesHt - avoirsHt - totalCout) / (ventesHt - avoirsHt)) * 100) : 0,
    valeurStock: r3(stockData.rows.reduce((s, r) => s + r.valeur, 0)),
  };
}
