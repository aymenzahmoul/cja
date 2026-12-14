# Design system — Contoir Djerba Aluminium ERP

Documentation vivante disponible dans l'application : **`/design-system`** (menu *Atelier & finance → Design system*).

## Structure

```
src/app/globals.css            Tokens CSS (@theme), composants, animations, impression
src/components/ds/tokens.ts    Source de vérité : couleurs, typo, espacements, rayons, ombres, motion, z-index
src/components/ds/primitives.tsx  Button, Input, Select, Field, Badge, StatusBadge, Card, Stat, Tabs, Steps…
src/components/ds/data.tsx     BarChart, Sparkline, Donut, RankList, Gauge, DeltaBadge
src/components/ds/feedback.tsx Modal, ToastHost, ToastCard, ToastDemo, SegmentedControl, Accordion
src/components/ds/showcase.tsx Démos interactives (page design system uniquement)
src/components/ds/index.ts     Point d'entrée : import { … } from "@/components/ds"
src/components/ui.tsx          Couche de compatibilité pour les écrans existants
```

## Tokens

| Famille | Tokens principaux | Usage |
| --- | --- | --- |
| Marque | `ink`, `petrol` (`brand-500`), `accent` (`copper-500`), `canvas`, `line`, `muted` | Surfaces, actions, accents |
| Sémantique | `success-*`, `warning-*`, `danger-*`, `info-*`, `violet-*` | Statuts métier, alertes |
| Typographie | `font-sans`, `font-mono`, échelle `2xs → 3xl` | Titres, corps, chiffres tabulaires |
| Espacements | base 4 px (`1 = 4 px`), grille 8 px | Grilles de formulaires, padding de carte |
| Rayons | `xs 4`, `sm 6`, `md 8`, `lg 10`, `xl 12`, `full` | Badges → cartes/modales |
| Ombres | `xs`, `sm`, `md`, `lg`, `xl`, `focus` | Élévation et anneau de focus |
| Motion | `fast 120 ms`, `base 180 ms`, `slow 260 ms` + courbes | Micro-interactions |
| Z-index | `sticky 20`, `menu 30`, `overlay 50`, `toast 60` | Empilement |

Les tons sont mappés aux statuts métier dans `STATUS_TONES` (`src/lib/format.ts`) : un `StatusBadge` hérite donc toujours de la bonne couleur.

## Conventions

- **Montants** : toujours 3 décimales + `TND` (`<Money />`, `amount()`, `money()`), chiffres tabulaires et alignement à droite.
- **Statuts** : jamais de couleur en dur, utiliser `<StatusBadge statut="…" />`.
- **Feedback** : une Server Action redirige avec `?ok=…` ou `?err=…` ; `ToastHost` (monté dans le layout) affiche la notification et nettoie l'URL.
- **Icônes** : `Icon` + `aria-label` obligatoire sur les boutons icône.
- **Impression** : `.print-block` = contenu A4, `.no-print` = chrome applicatif.
- **Accessibilité** : focus visible, navigation clavier, `Échap` ferme les modales, `prefers-reduced-motion` respecté, contraste AA.

## Ajouter un composant

1. Ajouter les tokens nécessaires dans `globals.css` (`@theme`) et, si documentés, dans `tokens.ts`.
2. Créer la primitive dans `ds/primitives.tsx` (serveur) ou `ds/feedback.tsx` (client, avec `"use client"`).
3. Exporter via `ds/index.ts` et, si destiné aux écrans existants, via `components/ui.tsx`.
4. Documenter l'usage dans `/design-system` (exemple + règle à faire / à éviter).
