import { z } from "zod";

/* ==========================================================================
   Schémas de validation du backend REST (zod)
   ========================================================================== */

const amount = z.coerce.number().min(0);
const percent = z.coerce.number().min(0).max(100);
const text = (max = 250) => z.string().trim().max(max);
const optionalText = (max = 250) =>
  text(max)
    .optional()
    .nullable()
    .transform((v) => (v === "" ? null : (v ?? null)));
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format attendu AAAA-MM-JJ")
  .optional()
  .nullable()
  .transform((v) => (v === "" ? null : (v ?? null)));

export const clientSchema = z.object({
  code: optionalText(30),
  raisonSociale: text(160).min(2, "La raison sociale est obligatoire."),
  categorie: z.enum(["menuiserie", "batiment", "revendeur", "particulier"]).default("menuiserie"),
  niveauPrix: z.enum(["gros", "demi_gros", "detail"]).default("demi_gros"),
  matriculeFiscal: optionalText(40),
  adresse: optionalText(250),
  ville: optionalText(80),
  telephone: optionalText(40),
  email: z.string().trim().email("E-mail invalide").optional().nullable().or(z.literal("")).transform((v) => (v ? v : null)),
  contactNom: optionalText(120),
  conditionsPaiement: z.coerce.number().int().min(0).max(365).default(30),
  plafondCredit: amount.default(0),
  notes: optionalText(500),
  actif: z.coerce.boolean().default(true),
});
export const clientPatchSchema = clientSchema.partial();

export const supplierSchema = z.object({
  code: optionalText(30),
  raisonSociale: text(160).min(2, "La raison sociale est obligatoire."),
  matriculeFiscal: optionalText(40),
  adresse: optionalText(250),
  ville: optionalText(80),
  telephone: optionalText(40),
  email: z.string().trim().email("E-mail invalide").optional().nullable().or(z.literal("")).transform((v) => (v ? v : null)),
  contactNom: optionalText(120),
  delaiLivraison: z.coerce.number().int().min(0).max(180).default(15),
  conditionsAchat: optionalText(250),
  notes: optionalText(500),
  actif: z.coerce.boolean().default(true),
});
export const supplierPatchSchema = supplierSchema.partial();

export const articleSchema = z.object({
  reference: text(40).min(1, "La référence est obligatoire."),
  designation: text(200).min(2, "La désignation est obligatoire."),
  famille: z.enum(["profil", "accessoire", "quincaillerie", "joint", "vitrage", "volet", "moteur", "tole", "machine"]).default("profil"),
  serie: optionalText(20),
  unite: z.enum(["piece", "ml", "m2", "kg"]).default("ml"),
  dimension: optionalText(120),
  longueurStandard: amount.default(6000),
  poidsParMetre: amount.default(0),
  prixAchat: amount.default(0),
  prixGros: amount.default(0),
  prixDemiGros: amount.default(0),
  prixDetail: amount.default(0),
  tva: percent.default(19),
  seuilMin: amount.default(0),
  emplacement: optionalText(40),
  actif: z.coerce.boolean().default(true),
  notes: optionalText(500),
});
export const articlePatchSchema = articleSchema.partial();

export const movementSchema = z.object({
  type: z.enum(["entree", "sortie", "transfert", "ajustement"]),
  articleId: z.coerce.number().int().positive(),
  warehouseId: z.coerce.number().int().positive(),
  warehouseDestId: z.coerce.number().int().positive().optional().nullable(),
  quantite: z.coerce.number().refine((v) => v !== 0, "La quantité ne peut pas être nulle."),
  prixUnitaire: amount.default(0),
  date: isoDate,
  motif: optionalText(250),
});

export const documentLineSchema = z.object({
  articleId: z.coerce.number().int().positive().optional().nullable(),
  reference: optionalText(40),
  designation: text(200).min(1),
  unite: z.enum(["piece", "ml", "m2", "kg"]).default("piece"),
  dimension: optionalText(120),
  longueur: z.coerce.number().min(0).optional().nullable(),
  largeur: z.coerce.number().min(0).optional().nullable(),
  nombre: z.coerce.number().min(0).optional().nullable(),
  surMesure: z.coerce.boolean().default(false),
  quantite: z.coerce.number().refine((v) => v > 0, "Quantité > 0 requise."),
  poids: amount.default(0),
  prixUnitaire: amount,
  remisePct: percent.default(0),
  tva: percent.default(19),
});

export const DOCUMENT_TYPES = [
  "devis",
  "commande_client",
  "bl",
  "facture",
  "avoir",
  "demande_achat",
  "commande_fournisseur",
  "reception",
  "facture_fournisseur",
] as const;

export const documentSchema = z
  .object({
    type: z.enum(DOCUMENT_TYPES),
    date: isoDate,
    dateValidite: isoDate,
    dateEcheance: isoDate,
    clientId: z.coerce.number().int().positive().optional().nullable(),
    supplierId: z.coerce.number().int().positive().optional().nullable(),
    warehouseId: z.coerce.number().int().positive().optional().nullable(),
    referenceExterne: optionalText(80),
    statut: z
      .enum(["brouillon", "envoye", "valide", "livre", "receptionne", "emise", "payee", "partiellement_payee", "annule"])
      .default("brouillon"),
    sourceDocumentId: z.coerce.number().int().positive().optional().nullable(),
    remiseGlobalePct: percent.default(0),
    timbre: amount.default(0),
    notes: optionalText(800),
    conditions: optionalText(800),
    lines: z.array(documentLineSchema).min(1, "Au moins une ligne est requise."),
  })
  .refine((d) => d.clientId || d.supplierId, { message: "clientId ou supplierId est requis.", path: ["clientId"] });

export const documentPatchSchema = z.object({
  statut: z.enum(["brouillon", "envoye", "valide", "livre", "receptionne", "emise", "payee", "partiellement_payee", "annule"]).optional(),
  notes: optionalText(800).optional(),
  conditions: optionalText(800).optional(),
  dateEcheance: isoDate,
  remiseGlobalePct: percent.optional(),
  timbre: amount.optional(),
});

export const paymentSchema = z.object({
  sens: z.enum(["encaissement", "decaissement"]).default("encaissement"),
  mode: z.enum(["espece", "cheque", "virement", "traite"]).default("virement"),
  montant: z.coerce.number().positive("Le montant doit être supérieur à zéro."),
  date: isoDate,
  clientId: z.coerce.number().int().positive().optional().nullable(),
  supplierId: z.coerce.number().int().positive().optional().nullable(),
  documentId: z.coerce.number().int().positive().optional().nullable(),
  reference: optionalText(80),
  echeance: isoDate,
  statut: z.enum(["encaisse", "a_encaisser", "impaye"]).default("encaisse"),
  notes: optionalText(400),
});

export const cutPieceSchema = z.object({
  designation: text(120).min(1),
  longueur: z.coerce.number().positive(),
  largeur: z.coerce.number().positive().optional().nullable(),
  quantite: z.coerce.number().int().positive(),
});

export const cutOrderSchema = z.object({
  articleId: z.coerce.number().int().positive(),
  warehouseId: z.coerce.number().int().positive(),
  clientId: z.coerce.number().int().positive().optional().nullable(),
  documentId: z.coerce.number().int().positive().optional().nullable(),
  date: isoDate,
  longueurBarre: z.coerce.number().positive().default(6000),
  margeChute: percent.default(10),
  nombreBarres: z.coerce.number().int().positive().optional().nullable(),
  operateur: optionalText(80),
  notes: optionalText(500),
  pieces: z.array(cutPieceSchema).min(1, "Au moins une pièce est requise."),
});

export const settingsSchema = z.object({
  companyName: text(160).optional(),
  legalForm: optionalText(40),
  address: optionalText(250),
  city: optionalText(80),
  postalCode: optionalText(20),
  phone: optionalText(40),
  email: optionalText(120),
  website: optionalText(120),
  matriculeFiscal: optionalText(40),
  rc: optionalText(40),
  rib: optionalText(60),
  bank: optionalText(120),
  tvaDefault: percent.optional(),
  timbreFiscal: amount.optional(),
  paymentTermsDays: z.coerce.number().int().min(0).max(365).optional(),
  cutWasteMargin: percent.optional(),
  legalMentions: optionalText(1200),
  numbering: z.record(z.string(), z.object({ prefix: z.string().trim().min(1).max(8), padding: z.coerce.number().int().min(1).max(8) })).optional(),
});

export const inventorySchema = z.object({
  warehouseId: z.coerce.number().int().positive(),
  date: isoDate,
  notes: optionalText(400),
  counts: z.array(z.object({ articleId: z.coerce.number().int().positive(), quantitePhysique: z.coerce.number().min(0) })).optional(),
});

export const warehouseSchema = z.object({
  code: optionalText(20),
  nom: text(120).min(2, "Le nom du dépôt est obligatoire."),
  type: z.enum(["entrepot", "magasin", "chutes"]).default("entrepot"),
  adresse: optionalText(250),
  actif: z.coerce.boolean().default(true),
});

export const offcutSchema = z.object({
  articleId: z.coerce.number().int().positive(),
  warehouseId: z.coerce.number().int().positive(),
  longueur: z.coerce.number().min(0).default(0),
  largeur: z.coerce.number().min(0).optional().nullable(),
  quantite: z.coerce.number().int().positive().default(1),
  statut: z.enum(["disponible", "reutilisee", "declassee"]).default("disponible"),
  origine: optionalText(250),
  cutOrderId: z.coerce.number().int().positive().optional().nullable(),
});
export const offcutPatchSchema = offcutSchema.partial().omit({ articleId: true, warehouseId: true });

export const inventoryCountsSchema = z.object({
  counts: z.array(z.object({ articleId: z.coerce.number().int().positive(), quantitePhysique: z.coerce.number().min(0) })).min(1),
});

export const paymentPatchSchema = z.object({
  statut: z.enum(["encaisse", "a_encaisser", "impaye"]).optional(),
  reference: optionalText(80).optional(),
  echeance: isoDate,
  notes: optionalText(400).optional(),
});

export const cutOrderPatchSchema = z.object({
  statut: z.enum(["a_faire", "en_cours", "termine"]).optional(),
  nombreBarres: z.coerce.number().int().positive().optional(),
  operateur: optionalText(80).optional(),
  notes: optionalText(500).optional(),
  margeChute: percent.optional(),
});

export const numberingSchema = z.object({
  rules: z.record(z.string(), z.object({ prefix: z.string().trim().min(1).max(8), padding: z.coerce.number().int().min(1).max(8) })),
});
