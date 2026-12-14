# Identité de marque — CJA ERP

## 1. Audit visuel (étape 2 du prompt master)

| Élément | Constat |
| --- | --- |
| Site officiel | `https://www.cja.com.tn` — **injoignable** depuis l'environnement de build (aucun téléchargement d'asset possible) |
| Assets présents dans le dépôt | aucun (dossier `public/` absent avant cette itération) |
| Logo officiel | **non fourni** → emplacement dédié créé, aucun logo généré par IA |
| Société (vérifiée) | Comptoir Jerba d'Aluminium (CJA) — Km 1 Route de Zarzis, Essouani, Houmt Souk, Djerba · +216 75 668 326 · cja.jerba@gmail.com · distributeur agréé TPR |

## 2. Logo officiel — mode d'emploi

1. Déposer le fichier officiel dans **`public/brand/logo-cja.png`** (ou `.svg`, `.webp`, `.jpg`).
2. Aucun code à modifier : `src/components/brand.tsx` détecte le fichier et l'affiche (sidebar, connexion, en-tête).
3. En l'absence de fichier, un **lockup typographique neutre « CJA »** est affiché. Ce n'est **pas** un logo redessiné : c'est un placeholder documenté, à remplacer par l'asset officiel.

> Règle respectée : le logo n'est jamais généré, déformé ni recoloré.
>
> **Aucune requête 404** : l'existence du fichier est vérifiée au rendu serveur
> (`src/lib/brand-assets.ts`, `officialLogoUrl()`). Tant que l'asset officiel n'est pas déposé,
> aucune balise `<img>` ni `preload` n'est émise — le lockup typographique est rendu en CSS pur.

## 3. Palette institutionnelle (source unique)

Définie dans `src/lib/brand.ts` **et** dans le bloc `@theme` de `src/app/globals.css`.
Valeurs de référence actuelles (à ajuster sur les valeurs exactes du site une fois l'asset officiel disponible) :

| Rôle | Variable | Valeur | Usage ERP |
| --- | --- | --- | --- |
| Bleu foncé (primaire) | `--color-petrol` / `CJA_COLORS.navy` | `#0b3b6f` | sidebar, boutons primaires, titres, liens, graphiques |
| Bleu foncé hover | `--color-petrol-dark` | `#082c53` | hover/active |
| Bleu | `CJA_COLORS.blue` | `#1c6bc8` | accents, séries de graphiques |
| Bleu très clair | `--color-petrol-soft` | `#e8eef7` | fonds sélectionnés, badges |
| Bordeaux (accent) | `--color-accent` / `CJA_COLORS.bordeaux` | `#7b1f35` | accents de marque, alertes commerciales, KPI sensibles |
| Bordeaux clair | `--color-accent-soft` | `#f7e9ed` | fonds d'accent |
| Blanc | `--ds-surface` | `#ffffff` | cartes, tableaux |
| Fond application | `--color-canvas` | `#f3f6fa` | canvas |
| Texte | `--color-ink` | `#071a2e` | texte principal |
| Texte secondaire | `--color-muted` | `#5b7089` | légendes |
| Bordures | `--color-line` | `#dde5ef` | séparateurs |

Rappel : montants en **TND avec 3 décimales**, TVA **19 %** par défaut.

## 4. Design System

Aucun nouveau système créé : le design system existant (`src/components/ds`) a été **centralisé et re-thémé**.
Tokens, primitives, feedback et visualisation sont documentés sur `/design-system` (page vivante).
Guide technique : `DESIGN_SYSTEM.md`.

## 5. Architecture desktop / offline-first — décision

Le dépôt est une application **Next.js 16 (App Router) + PostgreSQL/Serveur**. Conformément à la consigne
« ne pas remplacer une technologie sans justification », aucun wrapper Electron n'a été ajouté dans cette
itération : l'ajout d'Electron sans packaging ni stratégie de réplication de la base dégraderait la fiabilité.

Feuille de route recommandée (documentée, non implémentée ici) :
1. Empaqueter l'application avec Electron (`main.js` chargeant le serveur Next en mode `standalone` local sur `127.0.0.1`, fenêtre native, pas d'exposition réseau).
2. Base locale PostgreSQL embarquée (ou SQLite via une couche Drizzle dédiée) + synchronisation différenciée.
3. Sauvegarde/restauration : `pg_dump`/`pg_restore` depuis un menu « Sauvegarde » (quotidienne + copie USB).
4. Mises à jour signées, journaux d'erreurs locaux, mode hors-ligne avec file d'attente d'écritures.

Tant que cette étape n'est pas validée, l'application reste pleinement fonctionnelle en navigateur local.


## 6. Mode aperçu intégré (`?embed=true`)

Les previews Arena chargent l'application dans une iframe sandboxée (`allow-scripts allow-same-origin`).
Conséquences prises en charge par l'application :

- le paramètre `embed=true` est **propagé** dans toutes les redirections (middleware → `/login`, `/acces-refuse`) ;
- après connexion, la redirection conserve `embed=true` (`/?embed=true`) ;
- deux cookies de session sont émis (`SameSite=None; Secure; Partitioned` **et** `SameSite=Lax`), donc la session
  fonctionne aussi bien dans l'iframe que dans un onglet ;
- l'application **ne tente jamais** de sortir du cadre (`window.top.location` interdit → retiré) : la seule action
  proposée est « Ouvrir dans un nouvel onglet » ;
- la page de connexion affiche un badge « Mode aperçu intégré ».

L'avertissement navigateur « an iframe with allow-scripts and allow-same-origin can escape its sandbox » provient
de l'iframe de la plateforme d'aperçu, **pas du code de l'ERP** : il ne peut être supprimé que côté hébergeur.
En production (desktop Electron ou serveur CJA), l'application s'exécute hors iframe et cet avertissement disparaît.
