/* ==========================================================================
   Design tokens — Comptoir Jerba d'Aluminium ERP
   Source de vérité unique : ces constantes alimentent la documentation vivante
   (/design-system) et sont alignées sur les variables CSS de globals.css.
   Les valeurs sont exprimées en hexadécimal pour être lisibles côté client.
   ========================================================================== */

export type TokenSwatch = { token: string; cssVar: string; value: string; usage: string; onDark?: boolean };
export type TokenGroup = { name: string; description: string; swatches: TokenSwatch[] };

export const BRAND = {
  ink: "#071a2e",
  petrol: "#0b3b6f",
  accent: "#7b1f35",
  canvas: "#f3f6fa",
} as const;

export const COLOR_GROUPS: TokenGroup[] = [
  {
    name: "Marque",
    description: "Identité de l'entreprise : bleu pétrole (structures, actions) et cuivre (accent, alertes commerciales).",
    swatches: [
      { token: "brand-900", cssVar: "--color-brand-900", value: "#041a33", usage: "Sidebar, fonds sombres", onDark: true },
      { token: "brand-700", cssVar: "--color-brand-700", value: "#072a52", usage: "Hover sur actions primaires", onDark: true },
      { token: "brand-500", cssVar: "--color-petrol", value: "#0b3b6f", usage: "Bouton primaire, liens, sélection" },
      { token: "brand-200", cssVar: "--color-brand-200", value: "#b3cff1", usage: "Bordures actives, jauges" },
      { token: "brand-50", cssVar: "--color-brand-50", value: "#eef4fb", usage: "Fond sélection de tableau" },
      { token: "copper-500", cssVar: "--color-accent", value: "#7b1f35", usage: "Accent, timbre, KPI à surveiller" },
      { token: "copper-50", cssVar: "--color-copper-50", value: "#f9eef1", usage: "Fond d'alerte commerciale" },
      { token: "ink", cssVar: "--color-ink", value: "#071a2e", usage: "Texte principal, boutons sombres", onDark: true },
    ],
  },
  {
    name: "Neutres",
    description: "Surfaces, bordures et texte. Base 4 px pour les espacements et grille de 8 px pour les blocs.",
    swatches: [
      { token: "surface", cssVar: "--ds-surface", value: "#ffffff", usage: "Cartes, champs, tableaux" },
      { token: "canvas", cssVar: "--color-canvas", value: "#f3f6fa", usage: "Fond d'application, en-têtes de tableaux" },
      { token: "line", cssVar: "--color-line", value: "#dde5ef", usage: "Bordures 1 px, séparateurs" },
      { token: "line-strong", cssVar: "--ds-border-strong", value: "#c6d4e4", usage: "Bordures au survol, axes" },
      { token: "text", cssVar: "--color-ink", value: "#071a2e", usage: "Texte principal (contraste AA)", onDark: true },
      { token: "muted", cssVar: "--color-muted", value: "#5b7089", usage: "Texte secondaire, légendes" },
    ],
  },
  {
    name: "Sémantique",
    description: "Un ton = une intention. Les statuts métier (payée, en retard, brouillon…) sont mappés sur ces tons.",
    swatches: [
      { token: "success", cssVar: "--color-success-600", value: "#039855", usage: "Validé, payé, disponible, terminé" },
      { token: "success-soft", cssVar: "--color-success-50", value: "#ecfdf3", usage: "Fond de badge succès" },
      { token: "warning", cssVar: "--color-warning-600", value: "#dc6803", usage: "Sous seuil, partiel, en cours" },
      { token: "warning-soft", cssVar: "--color-warning-50", value: "#fffaeb", usage: "Fond de badge avertissement" },
      { token: "danger", cssVar: "--color-danger-600", value: "#d92d20", usage: "Impayé, rupture, annulé" },
      { token: "danger-soft", cssVar: "--color-danger-50", value: "#fef3f2", usage: "Fond de badge erreur" },
      { token: "info", cssVar: "--color-info-600", value: "#1570ef", usage: "Information, devis envoyé" },
      { token: "info-soft", cssVar: "--color-info-50", value: "#eff8ff", usage: "Fond d'information" },
      { token: "violet", cssVar: "--color-violet-600", value: "#7f56d9", usage: "Facturé, fournisseurs" },
    ],
  },
];

export const TYPE_SCALE = [
  { name: "Display", className: "text-3xl font-semibold tracking-tight", size: "30 / 36", usage: "Page de connexion, titres de rapport" },
  { name: "Titre page", className: "text-2xl font-semibold tracking-tight", size: "24 / 32", usage: "H1 de chaque écran (PageHeader)" },
  { name: "Titre section", className: "text-[13px] font-semibold uppercase tracking-[0.09em]", size: "13 / 18", usage: "En-tête de carte" },
  { name: "Corps", className: "text-sm", size: "13 / 18", usage: "Texte courant, tableaux" },
  { name: "Secondaire", className: "text-xs text-muted", size: "11 / 16", usage: "Légendes, aides de champ" },
  { name: "Micro / eyebrow", className: "text-2xs font-semibold uppercase tracking-[0.14em] text-muted", size: "10 / 14", usage: "Sur-titres, badges" },
  { name: "Chiffres", className: "text-[22px] font-semibold tabular-nums", size: "22 / 28", usage: "KPI, totaux (toujours 3 décimales TND)" },
  { name: "Monospace", className: "mono text-xs", size: "11 / 16", usage: "Numéros de document, MF, RIB" },
];

export const SPACING_SCALE = [
  { token: "0.5", rem: "0.125rem", px: "2 px", usage: "Écart icône / texte" },
  { token: "1", rem: "0.25rem", px: "4 px", usage: "Base de la grille" },
  { token: "2", rem: "0.5rem", px: "8 px", usage: "Espacement interne compact" },
  { token: "3", rem: "0.75rem", px: "12 px", usage: "Gap des grilles de formulaire" },
  { token: "4", rem: "1rem", px: "16 px", usage: "Padding de carte mobile" },
  { token: "5", rem: "1.25rem", px: "20 px", usage: "Padding de carte desktop" },
  { token: "6", rem: "1.5rem", px: "24 px", usage: "Séparation de sections" },
  { token: "8", rem: "2rem", px: "32 px", usage: "Marge de page, impression" },
];

export const RADIUS_SCALE = [
  { token: "xs", value: "4 px", usage: "Badges, pastilles" },
  { token: "sm", value: "6 px", usage: "Boutons compacts, champs inline" },
  { token: "md", value: "8 px", usage: "Champs, boutons" },
  { token: "lg", value: "10 px", usage: "Boutons standards" },
  { token: "xl", value: "12 px", usage: "Cartes, modales" },
  { token: "full", value: "999 px", usage: "Badges de statut, avatars" },
];

export const SHADOW_SCALE = [
  { token: "xs", value: "0 1px 2px rgba(12,26,34,.05)", usage: "Cartes au repos" },
  { token: "sm", value: "0 1px 3px rgba(12,26,34,.08)", usage: "Boutons primaires, en-têtes collants" },
  { token: "md", value: "0 4px 12px rgba(12,26,34,.08)", usage: "Tooltips, menus" },
  { token: "lg", value: "0 12px 28px rgba(12,26,34,.12)", usage: "Toasts, panneaux flottants" },
  { token: "xl", value: "0 24px 48px rgba(12,26,34,.18)", usage: "Modales" },
  { token: "focus", value: "0 0 0 3px rgba(15,109,122,.18)", usage: "Anneau de focus sur champs et boutons" },
];

export const MOTION_SCALE = [
  { token: "fast", value: "120 ms", usage: "Hover, changement de couleur" },
  { token: "base", value: "180 ms", usage: "Ouverture de panneau, focus" },
  { token: "slow", value: "260 ms", usage: "Modales, toasts" },
  { token: "standard", value: "cubic-bezier(.2,0,.2,1)", usage: "Courbe par défaut" },
  { token: "entrance", value: "cubic-bezier(.16,1,.3,1)", usage: "Apparition (modale, toast)" },
];

export const Z_INDEX = [
  { token: "sticky", value: "20", usage: "En-tête d'application" },
  { token: "menu", value: "30", usage: "Menu mobile" },
  { token: "overlay", value: "50", usage: "Modales" },
  { token: "toast", value: "60", usage: "Notifications" },
];

export const TONES = ["teal", "green", "amber", "red", "blue", "violet", "slate"] as const;
export type DsTone = (typeof TONES)[number];

export const TONE_CLASSES: Record<DsTone, { badge: string; dot: string; bar: string; soft: string; text: string }> = {
  teal: { badge: "border-petrol/25 bg-petrol-soft text-petrol-dark", dot: "bg-petrol", bar: "bg-petrol", soft: "bg-petrol-soft", text: "text-petrol-dark" },
  green: { badge: "border-success-200 bg-success-50 text-success-700", dot: "bg-success-500", bar: "bg-success-500", soft: "bg-success-50", text: "text-success-700" },
  amber: { badge: "border-warning-200 bg-warning-50 text-warning-700", dot: "bg-warning-500", bar: "bg-warning-500", soft: "bg-warning-50", text: "text-warning-700" },
  red: { badge: "border-danger-200 bg-danger-50 text-danger-700", dot: "bg-danger-500", bar: "bg-danger-500", soft: "bg-danger-50", text: "text-danger-700" },
  blue: { badge: "border-info-200 bg-info-50 text-info-700", dot: "bg-info-500", bar: "bg-info-500", soft: "bg-info-50", text: "text-info-700" },
  violet: { badge: "border-violet-200 bg-violet-50 text-violet-700", dot: "bg-violet-500", bar: "bg-violet-500", soft: "bg-violet-50", text: "text-violet-700" },
  slate: { badge: "border-line bg-canvas text-muted", dot: "bg-slate-400", bar: "bg-slate-400", soft: "bg-canvas", text: "text-muted" },
};

export const ICONS = {
  dashboard: "M3 13h8V3H3v10Zm10 8h8V3h-8v18ZM3 21h8v-6H3v6Z",
  users: "M16 11a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm-8 0a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3 0-6 1.6-6 4v3h12v-3c0-2.4-3-4-6-4Zm8 0c-.7 0-1.4.1-2 .3 1.3 1 2 2.3 2 3.7V20h8v-3c0-2.4-3-4-8-4Z",
  check: "M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2Z",
  plus: "M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z",
  alert: "M12 2 1 21h22L12 2Zm0 5 7.5 12.5h-15L12 7Zm-1 4v4h2v-4h-2Zm0 5v2h2v-2h-2Z",
  info: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15h-2v-6h2v6Zm0-8h-2V7h2v2Z",
  file: "M14 2H6v20h12V6l-4-4Zm-2 2.8L16.2 8H12V4.8ZM8 12h8v2H8v-2Zm0 4h8v2H8v-2Z",
  money: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15.9V19h-2v-1.1c-1.7-.3-3-1.3-3.2-3h2c.2.8 1 1.3 2.2 1.3 1.2 0 1.9-.5 1.9-1.3 0-.8-.6-1.1-2.3-1.5-2-.4-3.5-1-3.5-2.9 0-1.6 1.2-2.6 2.9-2.9V6h2v1.6c1.6.3 2.7 1.2 2.9 2.7h-2c-.2-.7-.9-1.1-1.9-1.1-1.1 0-1.7.4-1.7 1.1 0 .7.7 1 2.3 1.4 2 .5 3.5 1.1 3.5 3 0 1.7-1.2 2.8-3.1 3.2Z",
  chart: "M3 21h18v-2H5V3H3v18Zm4-3h3V9H7v9Zm5 0h3V5h-3v13Zm5 0h3v-6h-3v6Z",
  search: "M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5Zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9Z",
  chevron: "M8.6 5.6 15 12l-6.4 6.4L7.2 17l4.9-5-4.9-5 1.4-1.4Z",
  close: "M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7 4.3 4.3l6.3 6.3 6.3-6.3 1.4 1.4Z",
  spark: "M12 2 9.2 9.2 2 12l7.2 2.8L12 22l2.8-7.2L22 12l-7.2-2.8L12 2Z",
} as const;

export type IconName = keyof typeof ICONS;
