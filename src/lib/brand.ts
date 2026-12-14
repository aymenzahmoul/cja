/* ==========================================================================
   Identité de marque CJA — Comptoir Jerba d'Aluminium
   --------------------------------------------------------------------------
   Source unique des couleurs institutionnelles. Les variables CSS de
   globals.css reprennent exactement ces valeurs : modifier ICI et dans
   globals.css (bloc @theme) pour propager à toute l'application.

   ⚠️ LOGO OFFICIEL : déposer le fichier officiel CJA (jamais régénéré par IA)
   dans `public/brand/logo-cja.png` (ou .svg/.webp/.jpg). Le composant
   <Logo /> l'affiche automatiquement ; en son absence, un lockup typographique
   neutre « CJA » est utilisé (placeholder, pas un logo redessiné).
   ========================================================================== */

export const BRAND = {
  legalName: "Comptoir Jerba d'Aluminium",
  shortName: "CJA",
  productName: "CJA ERP",
  tagline: "Profilés aluminium TPR & accessoires",
  address: "Km 1, Route de Zarzis — Essouani",
  city: "Houmt Souk — Djerba",
  postalCode: "4116",
  country: "Tunisie",
  phone: "+216 75 668 326",
  email: "cja.jerba@gmail.com",
  website: "https://www.cja.com.tn",
  assetPath: "/brand/logo-cja.png",
  assetCandidates: ["/brand/logo-cja.png", "/brand/logo-cja.svg", "/brand/logo-cja.webp", "/brand/logo-cja.jpg"],
} as const;

/** Palette institutionnelle CJA. */
export const CJA_COLORS = {
  navy: "#0b3b6f", // bleu foncé — couleur primaire (sidebar, titres, boutons)
  navyDark: "#082c53",
  navyDeep: "#041a33",
  blue: "#1c6bc8", // bleu — accents, liens, graphiques
  blueSoft: "#e8eef7",
  bordeaux: "#7b1f35", // bordeaux — accent de marque (logo, alertes, KPI)
  bordeauxDark: "#591628",
  bordeauxSoft: "#f7e9ed",
  white: "#ffffff",
  canvas: "#f3f6fa",
  text: "#071a2e",
  muted: "#5b7089",
  line: "#dde5ef",
} as const;

export const CJA_ON_DARK = "rgba(255,255,255,0.88)";
