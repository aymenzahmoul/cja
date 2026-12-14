/* Pure helpers shared by client and server components. */

export const r3 = (v: number) => Math.round((Number(v) + Number.EPSILON) * 1000) / 1000;
export const num = (v: unknown): number => {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(",", ".").replace(/\s/g, ""));
  return Number.isFinite(n) ? n : 0;
};

const nf = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const nfInt = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
const nfQty = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 3 });

export const amount = (v: unknown) => nf.format(num(v)).replace(/\u202f|\u00a0/gi, " ");
export const money = (v: unknown) => `${amount(v)} TND`;
export const qty = (v: unknown) => nfQty.format(num(v)).replace(/\u202f|\u00a0/gi, " ");
export const int = (v: unknown) => nfInt.format(num(v)).replace(/\u202f|\u00a0/gi, " ");

export const todayISO = () => new Date().toISOString().slice(0, 10);
export function fmtDate(v: string | Date | null | undefined) {
  if (!v) return "—";
  const d = typeof v === "string" ? new Date(`${v.slice(0, 10)}T12:00:00`) : v;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
}
export function fmtDateLong(v: string | Date | null | undefined) {
  if (!v) return "—";
  const d = typeof v === "string" ? new Date(`${v.slice(0, 10)}T12:00:00`) : v;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}
export function daysBetween(a: string, b: string) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
}
export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
export function monthLabel(iso: string) {
  return new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("fr-FR", { month: "short" });
}

/* ------------------------------- Vocabulaire ------------------------------ */

export const DOC_TYPES: Record<string, { label: string; short: string; side: "vente" | "achat" }> = {
  devis: { label: "Devis", short: "Devis", side: "vente" },
  commande_client: { label: "Bon de commande client", short: "Commande", side: "vente" },
  bl: { label: "Bon de livraison", short: "BL", side: "vente" },
  facture: { label: "Facture", short: "Facture", side: "vente" },
  avoir: { label: "Avoir / retour", short: "Avoir", side: "vente" },
  demande_achat: { label: "Demande d'achat", short: "Demande", side: "achat" },
  commande_fournisseur: { label: "Bon de commande fournisseur", short: "Cmd fourn.", side: "achat" },
  reception: { label: "Bon de réception", short: "Réception", side: "achat" },
  facture_fournisseur: { label: "Facture fournisseur", short: "Fact. fourn.", side: "achat" },
};

export const STATUS_LABELS: Record<string, string> = {
  brouillon: "Brouillon",
  envoye: "Envoyé",
  valide: "Validé",
  confirme: "Confirmé",
  livre: "Livré",
  receptionne: "Réceptionné",
  facture: "Facturé",
  emise: "Émise",
  payee: "Payée",
  partiellement_payee: "Partiellement payée",
  annule: "Annulé",
  a_faire: "À faire",
  en_cours: "En cours",
  termine: "Terminé",
  disponible: "Disponible",
  reutilisee: "Réutilisée",
  declassee: "Déclassée",
  a_encaisser: "À encaisser",
  encaisse: "Encaissé",
  impaye: "Impayé",
};

export type Tone = "slate" | "green" | "amber" | "red" | "blue" | "violet" | "teal";
export const STATUS_TONES: Record<string, Tone> = {
  brouillon: "slate", envoye: "blue", valide: "teal", confirme: "teal", livre: "green",
  receptionne: "green", facture: "violet", emise: "blue", payee: "green",
  partiellement_payee: "amber", annule: "red", a_faire: "slate", en_cours: "amber",
  termine: "green", disponible: "green", reutilisee: "blue", declassee: "slate",
  a_encaisser: "amber", encaisse: "green", impaye: "red",
};

export const FAMILLES: Record<string, string> = {
  profil: "Profilé",
  accessoire: "Accessoire",
  quincaillerie: "Quincaillerie",
  joint: "Joint & consommable",
  vitrage: "Vitrage",
  volet: "Volet roulant",
  moteur: "Moteur & automatisme",
  tole: "Tôle",
  machine: "Machine & outil",
};

export const UNITES: Record<string, string> = {
  piece: "pièce",
  ml: "mètre linéaire",
  m2: "m²",
  kg: "kg",
};
export const UNITE_SHORT: Record<string, string> = { piece: "pce", ml: "ml", m2: "m²", kg: "kg" };
export const UNITES_LIST = Object.keys(UNITES);

export const NIVEAUX: Record<string, string> = {
  gros: "Gros (revendeur)",
  demi_gros: "Demi-gros (pro)",
  detail: "Détail",
};

export const CATEGORIES_CLIENT: Record<string, { label: string; niveau: string }> = {
  menuiserie: { label: "Menuiserie", niveau: "demi_gros" },
  batiment: { label: "Entreprise de bâtiment", niveau: "demi_gros" },
  revendeur: { label: "Revendeur", niveau: "gros" },
  particulier: { label: "Particulier", niveau: "detail" },
};

export const WAREHOUSE_TYPES: Record<string, string> = {
  entrepot: "Entrepôt",
  magasin: "Magasin / atelier",
  chutes: "Zone chutes",
};

export const MOVEMENT_TYPES: Record<string, string> = {
  entree: "Entrée (réception)",
  sortie: "Sortie (vente / découpe)",
  transfert: "Transfert inter-dépôts",
  ajustement: "Ajustement d'inventaire",
  chute: "Entrée de chute",
};

export const PAYMENT_MODES: Record<string, string> = {
  espece: "Espèces",
  cheque: "Chèque",
  virement: "Virement",
  traite: "Traite / lettre de change",
};

export type PriceArticle = {
  prixGros: string | number;
  prixDemiGros: string | number;
  prixDetail: string | number;
  tva: string | number;
  unite: string;
  poidsParMetre?: string | number | null;
};

export function priceFor(article: PriceArticle, niveau: string) {
  if (niveau === "gros") return num(article.prixGros);
  if (niveau === "detail") return num(article.prixDetail);
  return num(article.prixDemiGros);
}

/* ----------------------------- Calculs lignes ----------------------------- */

export type CalcLine = { quantite: number; prixUnitaire: number; remisePct: number; tva: number };

export function computeTotals(lines: CalcLine[], remiseGlobalePct = 0, timbre = 0) {
  let brut = 0;
  let remiseLignes = 0;
  const tvaMap = new Map<number, number>();
  for (const l of lines) {
    const base = Math.max(0, num(l.quantite)) * Math.max(0, num(l.prixUnitaire));
    const net = base * (1 - Math.min(100, Math.max(0, num(l.remisePct))) / 100);
    brut += base;
    remiseLignes += base - net;
    const taux = num(l.tva);
    tvaMap.set(taux, (tvaMap.get(taux) ?? 0) + net * (taux / 100));
  }
  const netLignes = brut - remiseLignes;
  const remiseGlobale = netLignes * (Math.min(100, Math.max(0, num(remiseGlobalePct))) / 100);
  const totalHt = netLignes - remiseGlobale;
  const factor = netLignes > 0 ? totalHt / netLignes : 0;
  const tvaLines = [...tvaMap.entries()]
    .filter(([, v]) => v > 0)
    .map(([taux, v]) => ({ taux, montant: r3(v * factor) }));
  const totalTva = tvaLines.reduce((s, t) => s + t.montant, 0);
  return {
    brut: r3(brut),
    remiseLignes: r3(remiseLignes),
    remiseGlobale: r3(remiseGlobale),
    totalHt: r3(totalHt),
    totalTva: r3(totalTva),
    tvaLines,
    timbre: r3(num(timbre)),
    totalTtc: r3(totalHt + totalTva + num(timbre)),
  };
}

/**
 * Quantité de matière et poids pour une ligne sur mesure.
 * longueur / largeur en millimètres, nombre = nombre de pièces.
 */
export function computeSurMesure(input: {
  unite: string;
  longueur: number;
  largeur: number;
  nombre: number;
  poidsParMetre: number;
  margeChute: number;
}) {
  const L = Math.max(0, num(input.longueur)) / 1000;
  const W = Math.max(0, num(input.largeur)) / 1000;
  const n = Math.max(0, num(input.nombre));
  const marge = 1 + Math.max(0, num(input.margeChute)) / 100;
  const poidsM = Math.max(0, num(input.poidsParMetre));
  let quantite = n;
  let poids = n * poidsM * 0.35;
  if (input.unite === "ml") {
    quantite = n * L * marge;
    poids = n * L * poidsM;
  } else if (input.unite === "m2") {
    quantite = n * (L || 1) * (W || 1) * marge;
    poids = n * (L || 1) * (W || 1) * poidsM;
  } else if (input.unite === "kg") {
    quantite = n * (L || 0) * poidsM * marge;
    poids = quantite;
  } else {
    poids = n * poidsM;
  }
  return { quantite: r3(quantite), poids: r3(poids) };
}

/** Optimisation de découpe : First-Fit Decreasing sur des barres. */
export function optimizeBars(
  pieces: { designation: string; longueur: number; quantite: number }[],
  barLength: number,
) {
  type Placed = { designation: string; longueur: number };
  const list: Placed[] = [];
  for (const p of pieces) {
    for (let i = 0; i < Math.max(0, Math.floor(num(p.quantite))); i++) {
      if (num(p.longueur) > 0) list.push({ designation: p.designation, longueur: num(p.longueur) });
    }
  }
  list.sort((a, b) => b.longueur - a.longueur);
  const bars: { pieces: Placed[]; used: number; waste: number }[] = [];
  for (const piece of list) {
    let target = bars.find((b) => b.used + piece.longueur <= barLength);
    if (!target) {
      target = { pieces: [], used: 0, waste: barLength };
      bars.push(target);
    }
    target.pieces.push(piece);
    target.used += piece.longueur;
    target.waste = barLength - target.used;
  }
  const totalUsed = bars.reduce((s, b) => s + b.used, 0);
  const totalWaste = bars.reduce((s, b) => s + b.waste, 0);
  return {
    bars,
    barCount: bars.length,
    totalUsed: r3(totalUsed),
    totalWaste: r3(totalWaste),
    yieldPct: bars.length ? r3((totalUsed / (bars.length * barLength)) * 100) : 0,
  };
}
