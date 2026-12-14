import {
  boolean,
  date,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const dec = (name: string, precision = 14, scale = 3) =>
  numeric(name, { precision, scale });

/* ------------------------------------------------------------------ */
/* Paramètres de l'entreprise                                          */
/* ------------------------------------------------------------------ */

export type NumberingRule = { prefix: string; padding: number };

export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  companyName: text("company_name").notNull().default("Comptoir Jerba d'Aluminium"),
  legalForm: text("legal_form").default("SARL"),
  address: text("address").default("Km 1, Route de Zarzis — Essouani"),
  city: text("city").default("Houmt Souk — Djerba"),
  postalCode: text("postal_code").default("4116"),
  country: text("country").default("Tunisie"),
  phone: text("phone").default("+216 75 668 326"),
  email: text("email").default("cja.jerba@gmail.com"),
  website: text("website").default("www.cja.com.tn"),
  matriculeFiscal: text("matricule_fiscal").default("1234567/A/M/000"),
  rc: text("rc").default("B0123452026"),
  rib: text("rib").default("08 123 00123456789 45"),
  bank: text("bank").default("BIAT — Agence Houmt Souk"),
  tvaDefault: dec("tva_default", 5, 2).notNull().default("19.00"),
  timbreFiscal: dec("timbre_fiscal", 10, 3).notNull().default("1.000"),
  paymentTermsDays: integer("payment_terms_days").notNull().default(30),
  cutWasteMargin: dec("cut_waste_margin", 6, 2).notNull().default("10.00"),
  legalMentions: text("legal_mentions").default(
    "Facture à régler selon les conditions convenues. Tout retard de paiement entraîne des pénalités de retard conformément à la réglementation en vigueur.",
  ),
  numbering: jsonb("numbering")
    .$type<Record<string, NumberingRule>>()
    .notNull()
    .default({
      devis: { prefix: "DEV", padding: 4 },
      commande_client: { prefix: "BC", padding: 4 },
      bl: { prefix: "BL", padding: 4 },
      facture: { prefix: "FAC", padding: 4 },
      avoir: { prefix: "AV", padding: 4 },
      demande_achat: { prefix: "DA", padding: 4 },
      commande_fournisseur: { prefix: "CF", padding: 4 },
      reception: { prefix: "BR", padding: 4 },
      facture_fournisseur: { prefix: "FF", padding: 4 },
    }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/* ------------------------------------------------------------------ */
/* Référentiel                                                         */
/* ------------------------------------------------------------------ */

export const clients = pgTable("clients", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  raisonSociale: text("raison_sociale").notNull(),
  categorie: text("categorie").notNull().default("menuiserie"),
  niveauPrix: text("niveau_prix").notNull().default("demi_gros"),
  matriculeFiscal: text("matricule_fiscal"),
  adresse: text("adresse"),
  ville: text("ville").default("Djerba"),
  telephone: text("telephone"),
  email: text("email"),
  contactNom: text("contact_nom"),
  conditionsPaiement: integer("conditions_paiement").notNull().default(30),
  plafondCredit: dec("plafond_credit").notNull().default("0.000"),
  notes: text("notes"),
  actif: boolean("actif").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  raisonSociale: text("raison_sociale").notNull(),
  matriculeFiscal: text("matricule_fiscal"),
  adresse: text("adresse"),
  ville: text("ville"),
  telephone: text("telephone"),
  email: text("email"),
  contactNom: text("contact_nom"),
  delaiLivraison: integer("delai_livraison").notNull().default(15),
  conditionsAchat: text("conditions_achat").default("Paiement à 30 jours fin de mois"),
  notes: text("notes"),
  actif: boolean("actif").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const articles = pgTable("articles", {
  id: serial("id").primaryKey(),
  reference: text("reference").notNull(),
  designation: text("designation").notNull(),
  famille: text("famille").notNull().default("profil"),
  unite: text("unite").notNull().default("ml"),
  dimension: text("dimension"),
  longueurStandard: dec("longueur_standard", 10, 1).default("6000.0"),
  poidsParMetre: dec("poids_par_metre", 12, 4).default("0.0000"),
  prixAchat: dec("prix_achat").notNull().default("0.000"),
  prixGros: dec("prix_gros").notNull().default("0.000"),
  prixDemiGros: dec("prix_demi_gros").notNull().default("0.000"),
  prixDetail: dec("prix_detail").notNull().default("0.000"),
  tva: dec("tva", 5, 2).notNull().default("19.00"),
  seuilMin: dec("seuil_min").notNull().default("0.000"),
  emplacement: text("emplacement"),
  serie: text("serie"),
  codeBarres: text("code_barres"),
  marque: text("marque"),
  imageUrl: text("image_url"),
  actif: boolean("actif").notNull().default(true),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const priceHistory = pgTable("price_history", {
  id: serial("id").primaryKey(),
  articleId: integer("article_id").notNull(),
  niveau: text("niveau").notNull().default("detail"),
  ancienPrix: dec("ancien_prix").notNull().default("0.000"),
  nouveauPrix: dec("nouveau_prix").notNull().default("0.000"),
  motif: text("motif"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/* ------------------------------------------------------------------ */
/* Stock                                                               */
/* ------------------------------------------------------------------ */

export const warehouses = pgTable("warehouses", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  nom: text("nom").notNull(),
  type: text("type").notNull().default("entrepot"),
  adresse: text("adresse"),
  actif: boolean("actif").notNull().default(true),
});

export const stock = pgTable(
  "stock",
  {
    id: serial("id").primaryKey(),
    articleId: integer("article_id").notNull(),
    warehouseId: integer("warehouse_id").notNull(),
    quantite: dec("quantite").notNull().default("0.000"),
    quantiteReservee: dec("quantite_reservee").notNull().default("0.000"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("stock_article_warehouse_idx").on(t.articleId, t.warehouseId)],
);

export const stockMovements = pgTable("stock_movements", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  type: text("type").notNull(),
  articleId: integer("article_id").notNull(),
  warehouseId: integer("warehouse_id").notNull(),
  warehouseDestId: integer("warehouse_dest_id"),
  quantite: dec("quantite").notNull().default("0.000"),
  prixUnitaire: dec("prix_unitaire").notNull().default("0.000"),
  motif: text("motif"),
  documentRef: text("document_ref"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const offcuts = pgTable("offcuts", {
  id: serial("id").primaryKey(),
  articleId: integer("article_id").notNull(),
  warehouseId: integer("warehouse_id").notNull(),
  longueur: dec("longueur", 10, 1).notNull().default("0.0"),
  largeur: dec("largeur", 10, 1),
  quantite: integer("quantite").notNull().default(1),
  statut: text("statut").notNull().default("disponible"),
  origine: text("origine"),
  cutOrderId: integer("cut_order_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const inventorySessions = pgTable("inventory_sessions", {
  id: serial("id").primaryKey(),
  reference: text("reference").notNull(),
  warehouseId: integer("warehouse_id").notNull(),
  date: date("date").notNull(),
  statut: text("statut").notNull().default("brouillon"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const inventoryLines = pgTable("inventory_lines", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(),
  articleId: integer("article_id").notNull(),
  quantiteTheorique: dec("quantite_theorique").notNull().default("0.000"),
  quantitePhysique: dec("quantite_physique").notNull().default("0.000"),
  ecart: dec("ecart").notNull().default("0.000"),
});

/* ------------------------------------------------------------------ */
/* Documents commerciaux (ventes + achats)                             */
/* ------------------------------------------------------------------ */

export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  numero: text("numero").notNull(),
  date: date("date").notNull(),
  dateEcheance: date("date_echeance"),
  dateValidite: date("date_validite"),
  clientId: integer("client_id"),
  supplierId: integer("supplier_id"),
  warehouseId: integer("warehouse_id"),
  referenceExterne: text("reference_externe"),
  statut: text("statut").notNull().default("brouillon"),
  sourceDocumentId: integer("source_document_id"),
  remiseGlobalePct: dec("remise_globale_pct", 6, 2).notNull().default("0.00"),
  totalHt: dec("total_ht").notNull().default("0.000"),
  totalRemise: dec("total_remise").notNull().default("0.000"),
  totalTva: dec("total_tva").notNull().default("0.000"),
  timbre: dec("timbre", 10, 3).notNull().default("0.000"),
  totalTtc: dec("total_ttc").notNull().default("0.000"),
  totalPaye: dec("total_paye").notNull().default("0.000"),
  totalPoids: dec("total_poids").notNull().default("0.000"),
  stockApplied: boolean("stock_applied").notNull().default(false),
  notes: text("notes"),
  conditions: text("conditions"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const documentLines = pgTable("document_lines", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").notNull(),
  position: integer("position").notNull().default(1),
  articleId: integer("article_id"),
  reference: text("reference"),
  designation: text("designation").notNull(),
  unite: text("unite").notNull().default("pièce"),
  dimension: text("dimension"),
  longueur: dec("longueur", 10, 1),
  largeur: dec("largeur", 10, 1),
  nombre: dec("nombre", 12, 3),
  surMesure: boolean("sur_mesure").notNull().default(false),
  quantite: dec("quantite").notNull().default("0.000"),
  poids: dec("poids").notNull().default("0.000"),
  prixUnitaire: dec("prix_unitaire").notNull().default("0.000"),
  remisePct: dec("remise_pct", 6, 2).notNull().default("0.00"),
  tva: dec("tva", 5, 2).notNull().default("19.00"),
  totalHt: dec("total_ht").notNull().default("0.000"),
});

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  sens: text("sens").notNull().default("encaissement"),
  mode: text("mode").notNull().default("espece"),
  montant: dec("montant").notNull().default("0.000"),
  clientId: integer("client_id"),
  supplierId: integer("supplier_id"),
  documentId: integer("document_id"),
  reference: text("reference"),
  echeance: date("echeance"),
  statut: text("statut").notNull().default("encaisse"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/* ------------------------------------------------------------------ */
/* Production / découpe                                                */
/* ------------------------------------------------------------------ */

export const cutOrders = pgTable("cut_orders", {
  id: serial("id").primaryKey(),
  numero: text("numero").notNull(),
  date: date("date").notNull(),
  statut: text("statut").notNull().default("a_faire"),
  articleId: integer("article_id").notNull(),
  warehouseId: integer("warehouse_id").notNull(),
  clientId: integer("client_id"),
  documentId: integer("document_id"),
  longueurBarre: dec("longueur_barre", 10, 1).notNull().default("6000.0"),
  margeChute: dec("marge_chute", 6, 2).notNull().default("10.00"),
  nombreBarres: integer("nombre_barres").notNull().default(0),
  operateur: text("operateur"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const cutPieces = pgTable("cut_pieces", {
  id: serial("id").primaryKey(),
  cutOrderId: integer("cut_order_id").notNull(),
  designation: text("designation").notNull(),
  longueur: dec("longueur", 10, 1).notNull().default("0.0"),
  largeur: dec("largeur", 10, 1),
  quantite: integer("quantite").notNull().default(1),
  poids: dec("poids").notNull().default("0.000"),
  ordre: integer("ordre").notNull().default(1),
});

export const documentSequences = pgTable(
  "document_sequences",
  {
    id: serial("id").primaryKey(),
    documentType: text("document_type").notNull(),
    year: integer("year").notNull(),
    lastNumber: integer("last_number").notNull().default(0),
  },
  (t) => [uniqueIndex("doc_seq_type_year_idx").on(t.documentType, t.year)],
);

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type Settings = typeof settings.$inferSelect;
export type Client = typeof clients.$inferSelect;
export type Supplier = typeof suppliers.$inferSelect;
export type Article = typeof articles.$inferSelect;
export type Warehouse = typeof warehouses.$inferSelect;
export type StockRow = typeof stock.$inferSelect;
export type StockMovement = typeof stockMovements.$inferSelect;
export type Offcut = typeof offcuts.$inferSelect;
export type InventorySession = typeof inventorySessions.$inferSelect;
export type InventoryLine = typeof inventoryLines.$inferSelect;
export type Doc = typeof documents.$inferSelect;
export type DocLine = typeof documentLines.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type CutOrder = typeof cutOrders.$inferSelect;
export type CutPiece = typeof cutPieces.$inferSelect;
export type PriceHistory = typeof priceHistory.$inferSelect;

/* ------------------------------------------------------------------ */
/* Utilisateurs, rôles & caisse                                        */
/* ------------------------------------------------------------------ */

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("vendeur"),
  telephone: text("telephone"),
  initials: text("initials"),
  actif: boolean("actif").notNull().default(true),
  dernierAcces: timestamp("dernier_acces", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const cashSessions = pgTable("cash_sessions", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  userId: integer("user_id"),
  fondCaisse: dec("fond_caisse").notNull().default("0.000"),
  totalEntrees: dec("total_entrees").notNull().default("0.000"),
  totalSorties: dec("total_sorties").notNull().default("0.000"),
  soldeCompte: dec("solde_compte").notNull().default("0.000"),
  statut: text("statut").notNull().default("ouverte"),
  notes: text("notes"),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type CashSession = typeof cashSessions.$inferSelect;

export const revokedSessions = pgTable("revoked_sessions", {
  signature: text("signature").primaryKey(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }).defaultNow().notNull(),
});

export const appMeta = pgTable("app_meta", {
  key: text("key").primaryKey(),
  value: text("value"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const articleImages = pgTable("article_images", {
  articleId: integer("article_id").primaryKey(),
  mime: text("mime").notNull(),
  data: text("data").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
