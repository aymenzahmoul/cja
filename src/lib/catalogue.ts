/* ==========================================================================
   Catalogue CJA par séries — définitions partagées (serveur + navigateur)
   --------------------------------------------------------------------------
   Les références suivent la numérotation par série (67101, 67102… / 40101…).
   Désignations, poids et prix du jeu de démonstration sont des EXEMPLES à
   remplacer par les données réelles du catalogue CJA / TPR.
   ========================================================================== */

export type SerieInfo = {
  key: string;
  label: string;
  usage: string;
  famille: string;
  unite: string;
  tone: string;
  image: string;
};

export const SERIES: SerieInfo[] = [
  { key: "67", label: "Série 67", usage: "Battant — fenêtres et portes ouvrant à la française", famille: "profil", unite: "ml", tone: "#0b3b6f", image: "/series/serie-67.jpg" },
  { key: "40", label: "Série 40", usage: "Coulissant — fenêtres et baies coulissantes", famille: "profil", unite: "ml", tone: "#1c6bc8", image: "/series/serie-40.jpg" },
  { key: "45", label: "Série 45", usage: "Coulissant renforcé — grandes baies", famille: "profil", unite: "ml", tone: "#124a86", image: "/series/serie-40.jpg" },
  { key: "STD", label: "Profilés standards", usage: "Tubes, cornières et plats", famille: "profil", unite: "ml", tone: "#5b7089", image: "/series/serie-67.jpg" },
  { key: "ACC", label: "Accessoires", usage: "Poignées, paumelles, serrures, roulettes", famille: "accessoire", unite: "piece", tone: "#7b1f35", image: "/series/accessoires.jpg" },
  { key: "JNT", label: "Joints & consommables", usage: "Joints, brosses, silicones", famille: "joint", unite: "ml", tone: "#3d5a80", image: "/series/accessoires.jpg" },
  { key: "VIT", label: "Vitrages", usage: "Verres clairs, feuilletés et doubles vitrages", famille: "vitrage", unite: "m2", tone: "#2a9d8f", image: "/series/vitrages-volets.jpg" },
  { key: "VR", label: "Volets & moteurs", usage: "Lames, coffres, coulisses et motorisations", famille: "volet", unite: "ml", tone: "#6d597a", image: "/series/vitrages-volets.jpg" },
];

export function serieInfo(key: string | null | undefined): SerieInfo {
  const found = SERIES.find((s) => s.key === key);
  if (found) return found;
  const k = key && key.trim() ? key.trim() : "—";
  return {
    key: k,
    label: /^\d+$/.test(k) ? `Série ${k}` : k === "—" ? "Sans série" : k,
    usage: "Série personnalisée",
    famille: "profil",
    unite: "ml",
    tone: "#5b7089",
    image: "",
  };
}

/** Séries présentes dans une liste d'articles, dans l'ordre du catalogue. */
export function orderedSeries(keys: (string | null | undefined)[]): SerieInfo[] {
  const present = [...new Set(keys.map((k) => (k && k.trim() ? k.trim() : "—")))];
  const known = SERIES.filter((s) => present.includes(s.key));
  const custom = present.filter((k) => !SERIES.some((s) => s.key === k)).sort().map((k) => serieInfo(k));
  return [...known, ...custom];
}

/** Prochaine référence libre d'une série numérique : 67101, 67102 → 67103. */
export function suggestReference(serie: string, references: string[]): string {
  const key = serie.trim();
  if (!/^\d+$/.test(key)) return "";
  const numbers = references
    .filter((r) => r.startsWith(key) && /^\d+$/.test(r) && r.length > key.length)
    .map((r) => Number(r));
  if (!numbers.length) return `${key}101`;
  return String(Math.max(...numbers) + 1);
}

/** Équivalent en barres d'un métrage de profilé. */
export function barsEquivalent(quantiteMl: number, longueurMm: number | null | undefined): number | null {
  const length = Number(longueurMm ?? 0);
  if (!length || length <= 0) return null;
  return Math.floor(quantiteMl / (length / 1000) + 1e-9);
}

/* ------------------------- Jeu de démonstration --------------------------- */

export const DEMO_DATA_VERSION = "demo-v2";

export type DemoArticle = {
  serie: string;
  reference: string;
  designation: string;
  famille: string;
  unite: string;
  dimension: string;
  longueur: number;
  poids: number;
  achat: number;
  detail: number;
  seuil: number;
  stock: number;
  low?: boolean;
};

const a = (
  serie: string,
  reference: string,
  designation: string,
  famille: string,
  unite: string,
  dimension: string,
  longueur: number,
  poids: number,
  achat: number,
  detail: number,
  seuil: number,
  stock: number,
  low = false,
): DemoArticle => ({ serie, reference, designation, famille, unite, dimension, longueur, poids, achat, detail, seuil, stock, low });

const BARRE = "barre 6 m";

export const DEMO_ARTICLES: DemoArticle[] = [
  // Série 67 — battant
  a("67", "67101", "Dormant fenêtre série 67", "profil", "ml", BARRE, 6000, 1.12, 10.9, 15.4, 120, 390),
  a("67", "67102", "Ouvrant fenêtre série 67", "profil", "ml", BARRE, 6000, 1.25, 12.1, 17.1, 120, 330),
  a("67", "67103", "Ouvrant porte série 67", "profil", "ml", BARRE, 6000, 1.58, 15.3, 21.6, 60, 150),
  a("67", "67104", "Traverse / meneau série 67", "profil", "ml", BARRE, 6000, 1.31, 12.7, 17.9, 60, 132),
  a("67", "67105", "Battement central série 67", "profil", "ml", BARRE, 6000, 0.74, 7.2, 10.2, 48, 90),
  a("67", "67106", "Parclose droite 22 mm", "profil", "ml", BARRE, 6000, 0.28, 2.7, 3.9, 150, 420),
  a("67", "67107", "Parclose arrondie 22 mm", "profil", "ml", BARRE, 6000, 0.3, 2.9, 4.2, 120, 96, true),
  a("67", "67108", "Seuil de porte série 67", "profil", "ml", BARRE, 6000, 0.92, 8.9, 12.6, 36, 60),
  a("67", "67109", "Montant renforcé série 67", "profil", "ml", BARRE, 6000, 1.74, 16.9, 23.8, 36, 42),
  a("67", "67110", "Rejet d'eau (bavette) série 67", "profil", "ml", BARRE, 6000, 0.33, 3.2, 4.6, 60, 0, true),
  a("67", "67111", "Élargisseur de dormant 30 mm", "profil", "ml", BARRE, 6000, 0.52, 5.0, 7.1, 36, 72),
  a("67", "67112", "Tapée d'isolation 60 mm", "profil", "ml", BARRE, 6000, 0.61, 5.9, 8.4, 36, 54),
  // Série 40 — coulissant
  a("40", "40101", "Rail bas 2 voies série 40", "profil", "ml", BARRE, 6000, 0.98, 9.3, 13.2, 120, 360),
  a("40", "40102", "Rail haut 2 voies série 40", "profil", "ml", BARRE, 6000, 0.86, 8.2, 11.6, 120, 348),
  a("40", "40103", "Montant latéral dormant série 40", "profil", "ml", BARRE, 6000, 0.79, 7.5, 10.7, 120, 300),
  a("40", "40104", "Montant ouvrant côté poignée", "profil", "ml", BARRE, 6000, 0.71, 6.8, 9.7, 150, 420),
  a("40", "40105", "Chicane (montant central) série 40", "profil", "ml", BARRE, 6000, 0.66, 6.3, 9.0, 150, 138, true),
  a("40", "40106", "Traverse haute ouvrant série 40", "profil", "ml", BARRE, 6000, 0.58, 5.5, 7.9, 120, 312),
  a("40", "40107", "Traverse basse ouvrant série 40", "profil", "ml", BARRE, 6000, 0.69, 6.6, 9.4, 120, 306),
  a("40", "40108", "Rail bas 3 voies série 40", "profil", "ml", BARRE, 6000, 1.36, 13.0, 18.4, 48, 78),
  a("40", "40109", "Cadre moustiquaire série 40", "profil", "ml", BARRE, 6000, 0.34, 3.3, 4.7, 90, 210),
  a("40", "40110", "Couvre-joint 40 mm", "profil", "ml", BARRE, 6000, 0.22, 2.1, 3.1, 90, 240),
  // Série 45 — coulissant renforcé
  a("45", "45101", "Rail bas renforcé 2 voies série 45", "profil", "ml", BARRE, 6000, 1.28, 12.3, 17.4, 60, 168),
  a("45", "45102", "Rail haut renforcé série 45", "profil", "ml", BARRE, 6000, 1.05, 10.1, 14.3, 60, 156),
  a("45", "45103", "Montant latéral série 45", "profil", "ml", BARRE, 6000, 0.97, 9.3, 13.2, 60, 144),
  a("45", "45104", "Montant ouvrant renforcé série 45", "profil", "ml", BARRE, 6000, 0.93, 8.9, 12.7, 60, 174),
  a("45", "45105", "Chicane renforcée série 45", "profil", "ml", BARRE, 6000, 0.88, 8.4, 12.0, 60, 48, true),
  a("45", "45106", "Traverse ouvrant série 45", "profil", "ml", BARRE, 6000, 0.81, 7.8, 11.1, 60, 162),
  // Profilés standards
  a("STD", "STD-T4040", "Tube carré 40 × 40 × 1,5", "profil", "ml", BARRE, 6000, 0.62, 5.9, 8.4, 60, 180),
  a("STD", "STD-T8040", "Tube rectangulaire 80 × 40 × 2", "profil", "ml", BARRE, 6000, 1.24, 11.9, 16.9, 36, 96),
  a("STD", "STD-C3030", "Cornière 30 × 30 × 2", "profil", "ml", BARRE, 6000, 0.31, 3.0, 4.3, 90, 240),
  a("STD", "STD-P4003", "Plat 40 × 3", "profil", "ml", BARRE, 6000, 0.32, 3.1, 4.4, 60, 120),
  // Accessoires
  a("ACC", "ACC-67-PG", "Poignée fenêtre série 67", "accessoire", "piece", "à l'unité", 0, 0, 4.2, 6.9, 80, 260),
  a("ACC", "ACC-67-PM", "Paumelle 2 lames série 67", "accessoire", "piece", "à l'unité", 0, 0, 2.3, 3.9, 150, 540),
  a("ACC", "ACC-67-CR", "Crémone 2 points série 67", "accessoire", "piece", "à l'unité", 0, 0, 9.8, 15.5, 40, 96),
  a("ACC", "ACC-67-SR", "Serrure porte 3 points", "accessoire", "piece", "à l'unité", 0, 0, 28.5, 42.0, 20, 34),
  a("ACC", "ACC-67-EQ", "Équerre d'assemblage série 67", "accessoire", "piece", "à l'unité", 0, 0, 0.65, 1.2, 400, 1800),
  a("ACC", "ACC-40-RL", "Roulette double réglable série 40", "accessoire", "piece", "à l'unité", 0, 0, 2.1, 3.6, 200, 720),
  a("ACC", "ACC-40-FM", "Fermeture coulissant (loqueteau)", "accessoire", "piece", "à l'unité", 0, 0, 3.4, 5.8, 120, 85, true),
  a("ACC", "ACC-40-BT", "Butée amortisseur coulissant", "accessoire", "piece", "à l'unité", 0, 0, 0.45, 0.9, 200, 640),
  a("ACC", "ACC-VIS", "Vis auto-perceuse 4,2 × 19 (boîte de 1000)", "accessoire", "piece", "boîte", 0, 0, 14.5, 22.0, 15, 42),
  // Joints & consommables
  a("JNT", "JNT-EPDM-V", "Joint EPDM de vitrage", "joint", "ml", "rouleau 100 m", 0, 0, 0.38, 0.7, 800, 2600),
  a("JNT", "JNT-BROSSE", "Joint brosse coulissant 5 × 6", "joint", "ml", "rouleau 100 m", 0, 0, 0.22, 0.45, 800, 3100),
  a("JNT", "JNT-BATT", "Joint de battement série 67", "joint", "ml", "rouleau 100 m", 0, 0, 0.42, 0.8, 500, 1400),
  a("JNT", "JNT-SIL", "Silicone neutre translucide 280 ml", "joint", "piece", "cartouche", 0, 0, 5.9, 9.5, 60, 148),
  // Vitrages
  a("VIT", "VIT-4", "Verre clair 4 mm", "vitrage", "m2", "découpe sur mesure", 0, 10, 16.5, 24.0, 30, 86),
  a("VIT", "VIT-6", "Verre clair 6 mm", "vitrage", "m2", "découpe sur mesure", 0, 15, 24.0, 35.0, 20, 54),
  a("VIT", "VIT-DV", "Double vitrage 4/12/4", "vitrage", "m2", "sur commande", 0, 20, 46.0, 68.0, 15, 12, true),
  a("VIT", "VIT-STAD", "Verre feuilleté 33.1", "vitrage", "m2", "découpe sur mesure", 0, 16, 52.0, 76.0, 10, 22),
  // Volets roulants & moteurs
  a("VR", "VR-L39", "Lame volet aluminium 39 mm", "volet", "ml", "barre 6 m", 6000, 0.21, 1.45, 2.3, 300, 960),
  a("VR", "VR-COF", "Coffre volet 165 mm", "volet", "ml", "barre 6 m", 6000, 1.1, 9.8, 14.9, 30, 66),
  a("VR", "VR-COU", "Coulisse volet roulant", "volet", "ml", "barre 6 m", 6000, 0.48, 4.2, 6.6, 60, 150),
  a("VR", "VR-M20", "Moteur tubulaire 20 Nm", "moteur", "piece", "à l'unité", 0, 0, 98.0, 145.0, 6, 14),
  a("VR", "VR-M40", "Moteur tubulaire 40 Nm", "moteur", "piece", "à l'unité", 0, 0, 128.0, 189.0, 4, 3, true),
  a("VR", "VR-TEL", "Télécommande 1 canal", "moteur", "piece", "à l'unité", 0, 0, 22.0, 35.0, 10, 26),
];

export const DEMO_SUPPLIERS = [
  { code: "FRN-0001", raisonSociale: "TPR — Profilés aluminium", ville: "Tunis", contactNom: "Service commercial", delaiLivraison: 10, conditionsAchat: "Paiement à 30 jours", groupe: "profil" },
  { code: "FRN-0002", raisonSociale: "Quincaillerie Alu Sfax (exemple)", ville: "Sfax", contactNom: "Nadia Sassi", delaiLivraison: 7, conditionsAchat: "Paiement à 30 jours", groupe: "quincaillerie" },
  { code: "FRN-0003", raisonSociale: "Miroiterie du Sud (exemple)", ville: "Gabès", contactNom: "Rached Tlili", delaiLivraison: 12, conditionsAchat: "Paiement à la livraison", groupe: "vitrage" },
  { code: "FRN-0004", raisonSociale: "Volets & Automatismes Tunisie (exemple)", ville: "Sousse", contactNom: "Imed Belhaj", delaiLivraison: 15, conditionsAchat: "Paiement à 45 jours", groupe: "volet" },
];

export const DEMO_CLIENTS = [
  { code: "CLI-0001", raisonSociale: "Menuiserie El Bahr", categorie: "menuiserie", niveauPrix: "demi_gros", ville: "Houmt Souk", telephone: "75 640 233", contactNom: "Mohamed El Bahr", conditionsPaiement: 30, plafondCredit: 25000 },
  { code: "CLI-0002", raisonSociale: "Société Bâtiment Djerba Sud", categorie: "batiment", niveauPrix: "demi_gros", ville: "Midoun", telephone: "75 730 118", contactNom: "Hédi Ben Salah", conditionsPaiement: 45, plafondCredit: 40000 },
  { code: "CLI-0003", raisonSociale: "Revendeur AluMed Midoun", categorie: "revendeur", niveauPrix: "gros", ville: "Midoun", telephone: "75 731 045", contactNom: "Slim Ferchichi", conditionsPaiement: 30, plafondCredit: 60000 },
  { code: "CLI-0004", raisonSociale: "Atelier Ben Arous", categorie: "menuiserie", niveauPrix: "demi_gros", ville: "Djerba", telephone: "75 652 987", contactNom: "Fethi Ben Arous", conditionsPaiement: 30, plafondCredit: 15000 },
  { code: "CLI-0005", raisonSociale: "Entreprise Guellala Construction", categorie: "batiment", niveauPrix: "demi_gros", ville: "Guellala", telephone: "75 690 441", contactNom: "Nizar Khemiri", conditionsPaiement: 60, plafondCredit: 30000 },
  { code: "CLI-0006", raisonSociale: "Menuiserie Sidi Mahres", categorie: "menuiserie", niveauPrix: "demi_gros", ville: "Midoun", telephone: "75 742 118", contactNom: "Taoufik Ben Jemaa", conditionsPaiement: 30, plafondCredit: 18000 },
  { code: "CLI-0007", raisonSociale: "Dépôt Alu Ghizen", categorie: "revendeur", niveauPrix: "gros", ville: "Ghizen", telephone: "75 655 771", contactNom: "Sofien Mabrouk", conditionsPaiement: 30, plafondCredit: 45000 },
  { code: "CLI-0008", raisonSociale: "Atelier Ferjani & Fils", categorie: "menuiserie", niveauPrix: "demi_gros", ville: "Houmt Souk", telephone: "75 641 903", contactNom: "Nabil Ferjani", conditionsPaiement: 30, plafondCredit: 14000 },
  { code: "CLI-0009", raisonSociale: "Alu Prestige Zarzis", categorie: "revendeur", niveauPrix: "gros", ville: "Zarzis", telephone: "75 781 442", contactNom: "Lotfi Ben Hmida", conditionsPaiement: 45, plafondCredit: 55000 },
  { code: "CLI-0010", raisonSociale: "Techno Façade Djerba", categorie: "batiment", niveauPrix: "demi_gros", ville: "Djerba", telephone: "75 656 990", contactNom: "Wassim Tounsi", conditionsPaiement: 45, plafondCredit: 38000 },
  { code: "CLI-0011", raisonSociale: "M. Khaled Trabelsi", categorie: "particulier", niveauPrix: "detail", ville: "Houmt Souk", telephone: "98 214 776", contactNom: null, conditionsPaiement: 0, plafondCredit: 0 },
  { code: "CLI-0012", raisonSociale: "Mme Sonia Ben Youssef", categorie: "particulier", niveauPrix: "detail", ville: "Djerba", telephone: "97 556 210", contactNom: null, conditionsPaiement: 0, plafondCredit: 0 },
];
