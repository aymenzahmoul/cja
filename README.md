# CJA ERP — Comptoir Jerba d'Aluminium

ERP professionnel (Next.js App Router + PostgreSQL/Drizzle) de **Comptoir Jerba d'Aluminium (CJA)**, Djerba :
référentiel clients/fournisseurs/articles, stock multi-dépôts, ventes (devis → BL → facture → avoir), achats, découpe
sur mesure, production, trésorerie, comptabilité simplifiée et pilotage. Interface 100 % française, montants en **TND à
3 décimales**, TVA **19 %**, numérotation paramétrable (`DEV-2026-0001`, `FAC-2026-0001`, `BL-2026-0001`).

## Comptes & rôles

Connexion : `/login`. **Mot de passe commun : `Cja@2026`** — 14 comptes, **2 par rôle** (guéris automatiquement
si un rôle n'a plus de compte actif : `ensureRoleAccounts`, exécuté au démarrage et à l'ouverture de `/login`).

| Rôle | Comptes | Périmètre |
| --- | --- | --- |
| Administrateur | `admin@cja.com.tn` · `admin2@cja.com.tn` | tout, utilisateurs, paramètres, API technique |
| Responsable commercial | `commercial@cja.com.tn` · `commercial2@cja.com.tn` | ventes, clients, produits, stock, production, rapports |
| Magasinier | `magasinier@cja.com.tn` · `magasinier2@cja.com.tn` | stock, inventaires, produits, production |
| Vendeur | `vendeur@cja.com.tn` · `vendeur2@cja.com.tn` | ventes, clients, produits, stock (lecture) |
| Caissier | `caisse@cja.com.tn` · `caisse2@cja.com.tn` | caisse, encaissements, ventes, clients |
| Comptable | `comptable@cja.com.tn` · `comptable2@cja.com.tn` | comptabilité, caisse, ventes, achats |
| Responsable des achats | `achats@cja.com.tn` · `achats2@cja.com.tn` | achats, fournisseurs, produits, stock, rapports |

Les permissions filtrent la navigation, les pages (serveur, `requirePermission`) et l'API (401/403).
Sur l'écran de connexion, un **sélecteur de rôle** permet de pré-remplir les identifiants en un clic (bouton « Utiliser »).
Depuis `/utilisateurs`, un administrateur peut créer un compte, changer un rôle, désactiver un accès,
réinitialiser un mot de passe et lancer « Compléter les comptes par rôle ». Identité visuelle : `BRAND.md`.

## Démarrage

```bash
cp .env.example .env          # renseigner DATABASE_URL
node scripts/init-db.mjs          # schéma + migrations + comptes (le catalogue se charge au 1er démarrage)
npm run dev                   # http://localhost:3000
```

| Commande | Effet |
| --- | --- |
| `node scripts/init-db.mjs` | Applique le schéma (`drizzle-kit push`) et baseline les migrations |
| Paramètres → Données de l'application | Recharge le catalogue par séries, ou vide toutes les données |
| `npx drizzle-kit generate` | Génère une nouvelle migration SQL dans `drizzle/` |

## Démarrage autonome (aucune préparation manuelle de la base)

À chaque démarrage (`src/instrumentation.ts`), l'application se met seule en état, que la base soit
vierge, partielle ou déjà remplie :

1. **Structure** : toutes les tables et index manquants sont créés (`src/lib/schema-sql.ts`,
   instructions `CREATE … IF NOT EXISTS` — rien n'est modifié ni supprimé dans l'existant) ;
2. **Comptes** : un compte par rôle est garanti ;
3. **Société et catalogue** : coordonnées CJA et catalogue par séries si la base est vide.

Il suffit donc de fournir `DATABASE_URL` et de lancer l'application. Après une modification de
`src/db/schema.ts`, régénérer la structure embarquée : `node scripts/gen-schema-sql.mjs`.

**Formulaires en mode aperçu** : quand les cookies sont refusés (cadre `iframe`, proxy), les formulaires
(ajout au stock, client, document, mouvement…) sont envoyés comme des formulaires HTML ordinaires, sans
requête interne ni en-tête spécial. En installation normale, l'envoi reste instantané.

## Catalogue par séries, images et ajout rapide

- **Séries** : les articles sont classés par série (`articles.serie`) — 67 (battant : 67101, 67102…),
  40 et 45 (coulissant), profilés standards, accessoires, joints, vitrages, volets & moteurs. Définitions dans
  `src/lib/catalogue.ts` ; une série libre peut être saisie (ex. 52).
- **Images** : chaque article affiche sa photo si elle existe, sinon un **schéma indicatif** de sa forme
  (dormant, ouvrant, traverse, rail, poignée, vitrage…) dessiné par `src/components/product-image.tsx`.
  Les photos sont réduites dans le navigateur puis stockées dans la table `article_images`
  (servies par `/api/articles/{id}/image`). Les images des cartes de séries sont dans `public/series/`.
- **Ajout rapide** (`/articles/nouveau`, bouton « + Ajouter un article » du stock et du catalogue) :
  série, référence (la suivante de la série est proposée), désignation, prix, quantité et photo.
  Pour un profilé, on saisit un **nombre de barres** ; les tarifs demi-gros (−6 %) et gros (−12 %) sont calculés.
- **Données** : au premier démarrage (base vide ou ancien jeu d'essai), le catalogue par séries est chargé
  automatiquement (`src/lib/seed.ts`). Depuis *Paramètres → Données de l'application*, un administrateur peut
  le recharger ou **vider toutes les données** pour saisir les données réelles (comptes et paramètres conservés).

> Les désignations, poids et prix du jeu fourni sont des **exemples** : à remplacer par le catalogue réel CJA / TPR.

## Base de données

PostgreSQL — 17 tables définies dans `src/db/schema.ts`, migrations versionnées dans `drizzle/`.

| Domaine | Tables |
| --- | --- |
| Configuration | `settings`, `document_sequences` |
| Référentiel | `clients`, `suppliers`, `articles`, `price_history` |
| Stock | `warehouses`, `stock`, `stock_movements`, `offcuts`, `inventory_sessions`, `inventory_lines` |
| Commercial | `documents`, `document_lines`, `payments` |
| Production | `cut_orders`, `cut_pieces` |

Contraintes clés : unicité `(article_id, warehouse_id)` sur `stock` et `(document_type, year)` sur les compteurs.

## Backend REST (`/api/v1`)

- Réponses `{ ok, apiVersion, data, meta }`, erreurs `{ ok: false, error: { status, message, details } }`.
- Validation stricte de toutes les entrées avec **zod** (422 détaillé), erreurs métier en 400, conflits en 409.
- Authentification optionnelle : définir `ERP_API_KEY` pour exiger `x-api-key` / `Authorization: Bearer`.
- Documentation vivante : **`/developpement`** (console de test) et **`/developpement/endpoints`** (référence complète).
- Contrat machine : **`/api/v1/openapi`** (OpenAPI 3.1).
- **61 endpoints** couvrant 100 % des actions de l'interface (tableau de correspondance front ↔ API sur `/developpement`).

| Méthode | Route | Description |
| --- | --- | --- |
| GET | `/api/v1` | Index, volumétrie, ressources |
| GET | `/api/v1/system/info` | Version PostgreSQL, lignes par table, migrations |
| GET/POST | `/api/v1/clients` | Liste (q, catégorie, tri, pagination) / création |
| GET/PATCH/DELETE | `/api/v1/clients/{id}` | Fiche, mise à jour partielle, désactivation |
| GET/POST | `/api/v1/suppliers` · `/api/v1/suppliers/{id}` | Idem fournisseurs |
| GET/POST | `/api/v1/articles` · `/api/v1/articles/{id}` | Catalogue, stock, historique des prix |
| GET | `/api/v1/stock` | Niveaux, alertes, valeur au prix d'achat |
| GET/POST | `/api/v1/stock/movements` | Journal / entrée, sortie, transfert, ajustement |
| GET/POST | `/api/v1/documents` | Documents commerciaux, totaux et filtres |
| GET/PATCH/DELETE | `/api/v1/documents/{id}` | Détail, statut (impact stock), suppression brouillon |
| POST | `/api/v1/documents/{id}/convert` | Chaîne devis → commande → BL → facture → avoir |
| GET/POST | `/api/v1/payments` | Règlements et recalcul du statut de facture |
| GET | `/api/v1/receivables` | Balance âgée et impayés |
| GET/POST | `/api/v1/cut-orders` · `/api/v1/cut-orders/{id}` | Ordres de découpe, optimisation des barres |
| GET/POST | `/api/v1/inventory` | Sessions d'inventaire et comptages |
| GET | `/api/v1/analytics` · `/api/v1/dashboard` | Analyses consolidées et KPI |
| GET/PATCH | `/api/v1/settings` | Paramètres société, TVA, timbre, numérotation |
| GET/POST | `/api/v1/warehouses` | Dépôts (entrepôt, magasin, chutes) + valeur du stock |
| GET/POST | `/api/v1/offcuts` · `GET/PATCH/DELETE /api/v1/offcuts/{id}` | Chutes : déclaration, réutilisation, déclassement |
| GET/POST | `/api/v1/inventory` · `GET/PATCH /api/v1/inventory/{id}` | Inventaires : session, comptages, écarts |
| POST | `/api/v1/inventory/{id}/validate` | Validation d'inventaire (ajustements de stock) |
| GET/PATCH/DELETE | `/api/v1/payments/{id}` | Statut de règlement, correction, suppression |
| PATCH/DELETE | `/api/v1/cut-orders/{id}` | État de l'ordre (consommation matière), suppression |
| GET | `/api/v1/accounting/journal` | Journaux ventes/achats/trésorerie (JSON, CSV, format logiciel) |
| GET | `/api/v1/accounting/summary` | TVA, timbres, trésorerie, créances, marge |
| GET/PATCH | `/api/v1/numbering` | Compteurs et règles de numérotation (`DEV-2026-0001`) |
| GET | `/api/v1/exports/{resource}` | Exports CSV : clients, suppliers, articles, stock, documents, payments, cut-orders |
| GET | `/api/v1/search?q=` | Recherche globale multi-entités |
| GET | `/api/health` | Healthcheck (`{ ok: true, database }`) |

### Exemple

```bash
curl -X POST http://localhost:3000/api/v1/documents \
  -H "Content-Type: application/json" -H "x-api-key: $ERP_API_KEY" \
  -d '{
    "type": "facture", "clientId": 1, "warehouseId": 1, "statut": "emise",
    "lines": [{ "articleId": 1, "designation": "Profilé coulissant 38 mm",
                "unite": "ml", "quantite": 48, "prixUnitaire": 14.8,
                "remisePct": 5, "tva": 19 }]
  }'
```

## Modules applicatifs

`/login` · `/` tableau de bord · `/caisse` · `/utilisateurs` · `/recherche` · `/clients` · `/fournisseurs` · `/articles` · `/stock` (niveaux, mouvements, inventaire) ·
`/ventes` (+ `/ventes/relances`) · `/achats` · `/production` · `/rapports` · `/comptabilite` · `/parametres` ·
`/design-system` · `/developpement` · impressions A4 (`/print/document/[id]`, `/print/decoupe/[id]`, `/print/relance/[id]`).

## Design system

Tokens, primitives, retours utilisateur et visualisation de données dans `src/components/ds` — documentation vivante sur
`/design-system`, guide dans `DESIGN_SYSTEM.md`.### Session persistante (jusqu'à la déconnexion)

L'utilisateur reste connecté sur **toutes les pages** tant qu'il ne clique pas sur « Se déconnecter »
(durée maximale `SESSION_TTL_DAYS`, 7 jours par défaut).

Le serveur (`src/middleware.ts`) accepte la session par **quatre canaux indépendants** :

| Canal | Usage |
| --- | --- |
| Cookies `cja_session` / `cja_session_lax` | installation normale (navigation instantanée) |
| En-tête `x-cja-session` | joint par le navigateur à toutes les requêtes internes (`src/lib/session-bootstrap.ts`) |
| Adresse de la page (`?s=`) | chargements complets : après connexion, rechargement, liens |
| Adresse de la page précédente (`Referer`) | toute requête émise depuis une page connectée |

- **Mode normal** (cookies acceptés) : le jeton est retiré de la barre d'adresse.
- **Mode aperçu** (cookies refusés : cadre `iframe`, proxy, navigateur strict) : la session voyage dans
  l'adresse de chaque page ; un clic de menu charge la page complète avec le jeton (`SessionKeeper`).
- **Rechargement ou aperçu relancé** : la page de connexion retrouve le jeton mémorisé (sessionStorage,
  localStorage, `window.name`), le valide et rouvre la page demandée sans redemander le mot de passe.
  En cas d'échec, une ligne « Diagnostic : … » sous le formulaire indique la cause.
- **Déconnexion** : la session est **révoquée côté serveur** (table `revoked_sessions`) : un ancien lien
  ou le bouton Précédent ne rouvre pas l'espace. Les cookies et le jeton mémorisé sont effacés.
- **Formulaires derrière un proxy** : `next.config.ts` autorise les origines d'aperçu
  (`*.arena.site`, `*.e2b.app`, `*.e2b.dev`) pour les Server Actions ; ajouter un domaine de production
  avec `SERVER_ACTIONS_ALLOWED_ORIGINS`.
- Diagnostic technique : `GET /api/auth/diagnostic` liste les canaux reçus par le serveur.

### Dépannage connexion

L'authentification est conçue pour fonctionner dans **tous** les contextes :

- **Deux cookies de session** sont émis à chaque connexion :
  `cja_session` (`SameSite=None; Secure; Partitioned`, requis dans un iframe cross-site) et
  `cja_session_lax` (`SameSite=Lax`, requis en HTTP local). Le serveur et le middleware acceptent
  le premier cookie valide : aucun réglage n'est nécessaire selon le protocole.
- Un cookie témoin `cja_probe` permet à l'interface de **détecter un blocage des cookies** et d'afficher
  une bannière « Ouvrir l'ERP en plein écran » (les navigateurs bloquent les cookies tiers dans certains
  cadres d'aperçu).
- La déconnexion supprime les trois cookies avec **exactement les mêmes attributs** que l'émission
  (sinon un cookie `Secure; Partitioned` survivrait).
- **Connexion toujours valide** : après authentification, la redirection embarque systématiquement
  un jeton signé (`/?s=…`). Le middleware l'échange contre les cookies, transmet la session aux pages
  et aux API, et `/login` redirige automatiquement vers l'espace si une session (cookie ou jeton) existe.
- **Session sans cookie** : si le navigateur refuse les cookies (iframe d'aperçu, réglage strict),
  la connexion renvoie une URL porteuse d'un jeton signé (`/?s=<jeton>`) ; le middleware l'accepte,
  le transmet aux pages **et** aux routes API (`x-cja-session`), et le conserve dans les redirections.
  Un composant client (`SessionKeeper`) mémorise le jeton et l'ajoute aux liens, formulaires GET et `fetch`
  internes. Dès que le cookie témoin est accepté, le jeton est retiré de l'URL — aucun impact sur une
  installation normale.
- **Connexion en deux temps** : le formulaire appelle `POST /api/auth/login` (JSON) puis effectue une
  **navigation complète** (`window.location`). Aucune navigation RSC n'est impliquée : un redémarrage du
  serveur ou un cache de bundles périmé ne provoque plus l'écran « This page couldn't load ».
- **Écrans d'erreur** : `src/app/error.tsx`, `src/app/global-error.tsx`, `src/app/not-found.tsx` et
  `src/app/loading.tsx` remplacent les pages anglaises par des écrans français avec « Réessayer / Recharger /
  Se reconnecter » et une référence technique (digest).
- **Autorisations** : appliquées dans le middleware (HTTP 307 vers `/acces-refuse`) **et** dans les pages
  (`requirePermission`) — un rôle non autorisé reçoit une page explicative listant ses modules accessibles.
- **Serveur arrêté ?** `curl http://127.0.0.1:3000/api/health` renvoie `000` : lancez `npm run build && npm start`
  (ou utilisez la preview). La base, elle, reste intacte.
- Si la page de connexion réapparaît malgré de bons identifiants, ouvrez `/login` en onglet plein écran
  (lien « /login en plein écran ») : le cookie `Lax` y est toujours accepté.
- Définir `AUTH_SECRET` en production (`openssl rand -hex 32`) pour une signature de session stable.


