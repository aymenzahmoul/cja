import { requirePermission } from "@/lib/auth";
import { Alert, Badge, Button, Card, PageHeader, Stat, StatusBadge, Tabs } from "@/components/ds";
import { ApiPlayground } from "@/components/api-playground";
import { API_GROUPS, ENDPOINTS } from "@/lib/api/catalog";
import { API_VERSION } from "@/lib/api/http";
import { db } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";


const COVERAGE = [
  { action: "Créer / modifier un client", actionName: "saveClientAction", endpoint: "POST · PATCH /api/v1/clients" },
  { action: "Créer / modifier un fournisseur", actionName: "saveSupplierAction", endpoint: "POST · PATCH /api/v1/suppliers" },
  { action: "Créer / modifier un article + prix", actionName: "saveArticleAction", endpoint: "POST · PATCH /api/v1/articles" },
  { action: "Créer un dépôt", actionName: "saveWarehouseAction", endpoint: "POST /api/v1/warehouses" },
  { action: "Saisir un mouvement de stock", actionName: "createMovementAction", endpoint: "POST /api/v1/stock/movements" },
  { action: "Déclarer / reclasser une chute", actionName: "createOffcutAction · setOffcutStatusAction", endpoint: "POST · PATCH /api/v1/offcuts" },
  { action: "Ouvrir et compter un inventaire", actionName: "createInventorySessionAction · saveInventoryCountsAction", endpoint: "POST /api/v1/inventory · PATCH /api/v1/inventory/{id}" },
  { action: "Valider un inventaire", actionName: "validateInventoryAction", endpoint: "POST /api/v1/inventory/{id}/validate" },
  { action: "Créer un document de vente / achat", actionName: "createDocumentAction", endpoint: "POST /api/v1/documents" },
  { action: "Changer le statut d'un document", actionName: "updateDocumentStatusAction", endpoint: "PATCH /api/v1/documents/{id}" },
  { action: "Convertir devis → BC → BL → facture", actionName: "convertDocumentAction", endpoint: "POST /api/v1/documents/{id}/convert" },
  { action: "Supprimer un brouillon", actionName: "deleteDocumentAction", endpoint: "DELETE /api/v1/documents/{id}" },
  { action: "Encaisser / décaisser", actionName: "addPaymentAction", endpoint: "POST /api/v1/payments" },
  { action: "Marquer une traite encaissée", actionName: "markPaymentAction", endpoint: "PATCH /api/v1/payments/{id}" },
  { action: "Créer un ordre de découpe", actionName: "createCutOrderAction", endpoint: "POST /api/v1/cut-orders" },
  { action: "Changer l'état d'un ordre (consommation matière)", actionName: "updateCutStatusAction", endpoint: "PATCH /api/v1/cut-orders/{id}" },
  { action: "Journaux et exports comptables", actionName: "getAccountingJournal · /api/export/journal", endpoint: "GET /api/v1/accounting/journal" },
  { action: "Exports CSV de gestion", actionName: "exports UI", endpoint: "GET /api/v1/exports/{resource}" },
  { action: "Paramètres société, TVA, timbre", actionName: "saveSettingsAction", endpoint: "PATCH /api/v1/settings" },
  { action: "Numérotation des documents", actionName: "saveSettingsAction (numbering)", endpoint: "GET · PATCH /api/v1/numbering" },
  { action: "Balance âgée / relances", actionName: "getReceivables", endpoint: "GET /api/v1/receivables" },
  { action: "Tableau de bord et rapports", actionName: "getDashboard · getAnalytics", endpoint: "GET /api/v1/dashboard · /api/v1/analytics" },
  { action: "Recherche transverse", actionName: "—", endpoint: "GET /api/v1/search?q=" },
  { action: "Connexion / session utilisateur", actionName: "loginAction · logoutAction", endpoint: "POST /api/v1/auth/login · GET /api/v1/auth/me" },
  { action: "Gérer les utilisateurs et rôles", actionName: "saveUserAction · toggleUserAction", endpoint: "GET · POST · PATCH /api/v1/users" },
  { action: "Ouvrir / clôturer la caisse", actionName: "openCashSessionAction · closeCashSessionAction", endpoint: "POST /api/v1/cash/journal" },
  { action: "Journal et export de caisse", actionName: "getPayments (caisse)", endpoint: "GET /api/v1/cash/journal?format=csv" },
];

const TABLES = [
  ["settings", "Paramètres société, TVA, timbre, numérotation"],
  ["clients / suppliers", "Référentiel tiers, conditions, plafonds"],
  ["articles / price_history", "Catalogue, grille tarifaire, historique des prix"],
  ["warehouses / stock", "Dépôts et niveaux de stock"],
  ["stock_movements / offcuts", "Journal de stock et chutes réutilisables"],
  ["inventory_sessions / inventory_lines", "Inventaires physiques et écarts"],
  ["documents / document_lines", "Devis, commandes, BL, factures, avoirs, achats"],
  ["payments", "Encaissements et décaissements"],
  ["cut_orders / cut_pieces", "Ordres de découpe et pièces"],
  ["document_sequences", "Compteurs de numérotation par type et exercice"],
];

export default async function DevelopmentPage() {  await requirePermission("technique");

  const info = await db.execute<{ version: string; db: string }>(sql`select version() as version, current_database() as db`);
  const counts = await db.execute<{ t: string; n: string }>(sql`
    select 'clients' as t, count(*)::text as n from clients
    union all select 'articles', count(*)::text from articles
    union all select 'documents', count(*)::text from documents
    union all select 'payments', count(*)::text from payments
    union all select 'cut_orders', count(*)::text from cut_orders
    union all select 'stock', count(*)::text from stock
  `);
  const rowMap = Object.fromEntries((counts.rows ?? []).map((r) => [r.t, Number(r.n)]));
  const pgVersion = (info.rows?.[0]?.version ?? "").split(" ").slice(0, 2).join(" ");
  const authEnabled = Boolean(process.env.ERP_API_KEY);

  return (
    <>
      <PageHeader
        eyebrow="Administration · Technique"
        title="Backend & base de données"
        subtitle="API REST versionnée, contrat OpenAPI, schéma PostgreSQL versionné par migrations et jeu de données de démonstration. Montants en TND avec 3 décimales, TVA 19 % par défaut."
      >
        <Button href="/api/v1" variant="outline" target="_blank" icon="file">
          Index JSON
        </Button>
        <Button href="/api/v1/openapi" variant="primary" target="_blank" icon="chart">
          OpenAPI 3.1
        </Button>
      </PageHeader>

      <Tabs
        items={[
          { href: "/developpement", label: "Vue d'ensemble", active: true },
          { href: "/developpement/endpoints", label: "Endpoints", active: false, count: ENDPOINTS.length },
          { href: "/design-system", label: "Design system", active: false },
          { href: "/parametres", label: "Paramètres métier", active: false },
        ]}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <Stat label="Endpoints REST" value={String(ENDPOINTS.length)} hint={`API ${API_VERSION}`} tone="teal" icon="▲" />
        <Stat label="Tables PostgreSQL" value="17" hint={pgVersion} tone="blue" icon="▦" />
        <Stat label="Clients" value={String(rowMap.clients ?? 0)} tone="green" icon="◆" />
        <Stat label="Articles" value={String(rowMap.articles ?? 0)} tone="violet" icon="▤" />
        <Stat label="Documents" value={String(rowMap.documents ?? 0)} tone="amber" icon="▥" />
        <Stat label="Règlements" value={String(rowMap.payments ?? 0)} tone="slate" icon="₮" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Tester l'API en direct" subtitle="Les requêtes sont exécutées depuis le navigateur sur le backend de production">
          <ApiPlayground />
        </Card>

        <div className="space-y-4">
          <Card title="Connexion" subtitle="Variables d'environnement">
            <div className="space-y-2 text-[11.5px]">
              <div className="rounded-lg border border-line bg-canvas px-3 py-2">
                <div className="mono text-[10.5px] text-muted">DATABASE_URL</div>
                <div className="mono truncate">postgresql://postgres:***@127.0.0.1:5432/app_db</div>
              </div>
              <div className="rounded-lg border border-line bg-canvas px-3 py-2">
                <div className="mono text-[10.5px] text-muted">ERP_API_KEY (optionnel)</div>
                <div>{authEnabled ? <StatusBadge statut="valide" label="Clé active" /> : <StatusBadge statut="brouillon" label="API ouverte" />}</div>
              </div>
              <div className="rounded-lg border border-line bg-canvas px-3 py-2">
                <div className="mono text-[10.5px] text-muted">ERP_API_CORS_ORIGIN (optionnel)</div>
                <div className="mono">{process.env.ERP_API_CORS_ORIGIN ?? "*"}</div>
              </div>
              <p className="text-[10.5px] leading-snug text-muted">
                Définissez <span className="mono">ERP_API_KEY</span> pour exiger l&apos;en-tête <span className="mono">x-api-key</span> sur toutes les routes
                <span className="mono"> /api/v1</span>.
              </p>
            </div>
          </Card>

          <Card title="Base de données" subtitle="PostgreSQL + Drizzle ORM">
            <div className="space-y-1.5 text-[11.5px]">
              <div className="flex justify-between gap-2"><span className="text-muted">Moteur</span><span className="font-semibold">{pgVersion}</span></div>
              <div className="flex justify-between gap-2"><span className="text-muted">Base</span><span className="mono font-semibold">{info.rows?.[0]?.db}</span></div>
              <div className="flex justify-between gap-2"><span className="text-muted">Schéma</span><span className="mono">public</span></div>
              <div className="flex justify-between gap-2"><span className="text-muted">Migrations</span><span className="mono">drizzle/0000_*.sql</span></div>
              <div className="flex justify-between gap-2"><span className="text-muted">Seeds</span><span className="mono">scripts/seed*.mjs</span></div>
            </div>
            <pre className="code-block mt-2">{`# schéma + baseline migrations
node scripts/init-db.mjs

# schéma + migrations + données
node scripts/init-db.mjs --seed

# équivalent manuel
npx drizzle-kit push`}</pre>
          </Card>

          <Card title="Sécurité" subtitle="Bonnes pratiques appliquées">
            <ul className="space-y-1 text-[11px] text-muted">
              <li>• Clé d&apos;API optionnelle (<span className="mono">x-api-key</span> / Bearer).</li>
              <li>• Validation stricte de toutes les entrées (zod) → HTTP 422 détaillé.</li>
              <li>• Requêtes paramétrées via Drizzle (aucune concaténation SQL).</li>
              <li>• Suppressions logiques dès qu&apos;un document existe.</li>
              <li>• Mouvements de stock et totaux recalculés côté serveur.</li>
              <li>• CORS configurable, <span className="mono">Cache-Control: no-store</span>.</li>
            </ul>
          </Card>
        </div>
      </div>

      <Card
        className="mt-4"
        title="Ressources de l'API"
        subtitle={`${ENDPOINTS.length} endpoints répartis en ${API_GROUPS.length} domaines métier`}
        action={<Button href="/developpement/endpoints" variant="outline" size="sm" iconRight="chevron">Voir le détail</Button>}
        bodyClassName="card-body"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {API_GROUPS.map((g) => {
            const list = ENDPOINTS.filter((e) => e.group === g.key);
            return (
              <div key={g.key} className="rounded-lg border border-line p-2.5">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[12px] font-semibold">{g.label}</span>
                  <Badge tone="teal">{list.length}</Badge>
                </div>
                <ul className="space-y-0.5">
                  {list.slice(0, 5).map((e) => (
                    <li key={`${e.method}-${e.path}`} className="mono truncate text-[10.5px] text-muted">
                      <span className="font-semibold text-ink">{e.method}</span> {e.path.replace("/api/v1", "")}
                    </li>
                  ))}
                  {list.length > 5 ? <li className="text-[10.5px] text-muted">+ {list.length - 5} autres…</li> : null}
                </ul>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Exemples d'appels" subtitle="cURL, JavaScript et Python">
          <pre className="code-block">{`# Lister les factures d'un client, paginées
curl -s "http://localhost:3000/api/v1/documents?type=facture&clientId=1&limit=5" \\
  -H "x-api-key: $ERP_API_KEY"

# Créer une facture (numérotation + TVA + timbre automatiques)
curl -X POST http://localhost:3000/api/v1/documents \\
  -H "Content-Type: application/json" \\
  -d '{
    "type": "facture",
    "clientId": 1,
    "warehouseId": 1,
    "timbre": 1,
    "lines": [{
      "articleId": 1,
      "designation": "Profilé coulissant 38 mm",
      "unite": "ml",
      "quantite": 48,
      "prixUnitaire": 14.800,
      "remisePct": 5,
      "tva": 19
    }]
  }'

# Convertir un devis en facture
curl -X POST http://localhost:3000/api/v1/documents/4/convert \\
  -H "Content-Type: application/json" -d '{"target":"facture"}'

# Entrée de stock
curl -X POST http://localhost:3000/api/v1/stock/movements \\
  -H "Content-Type: application/json" \\
  -d '{"type":"entree","articleId":1,"warehouseId":1,"quantite":120,"prixUnitaire":9.2}'`}</pre>
        </Card>

        <Card title="Schéma de la base" subtitle="17 tables, contraintes d'unicité sur stock et compteurs" bodyClassName="">
          <table className="tbl">
            <thead>
              <tr><th>Table(s)</th><th>Rôle</th></tr>
            </thead>
            <tbody>
              {TABLES.map(([t, role]) => (
                <tr key={t}>
                  <td className="mono text-[11px] font-semibold">{t}</td>
                  <td className="text-[11.5px] text-muted">{role}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="card-footer">
            <span className="text-[11px] text-muted">Intégrité : index unique <span className="mono">(article, dépôt)</span> et <span className="mono">(type, exercice)</span>.</span>
          </div>
        </Card>
      </div>


      <Card
        className="mt-4"
        title="Couverture front ↔ API"
        subtitle="Chaque action de l'interface dispose désormais de son endpoint REST équivalent"
        bodyClassName=""
      >
        <div className="scroll-x">
          <table className="tbl">
            <thead>
              <tr><th>Écran / action</th><th>Server Action (UI)</th><th>Endpoint REST</th></tr>
            </thead>
            <tbody>
              {COVERAGE.map((c) => (
                <tr key={c.action}>
                  <td className="font-medium">{c.action}</td>
                  <td className="mono text-[10.5px] text-muted">{c.actionName}</td>
                  <td><code className="mono rounded bg-canvas px-1.5 py-0.5 text-[10.5px]">{c.endpoint}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card-footer text-[11px] text-muted">
          <span>Les Server Actions restent utilisées par l&apos;interface ; l&apos;API expose les mêmes règles métier pour les intégrations (mobile, EDI, BI).</span>
          <span className="mono">{COVERAGE.length} actions couvertes</span>
        </div>
      </Card>

      <div className="mt-4">
        <Alert tone="blue" title="Formats et conventions">
          Réponses : <span className="mono">{`{ ok, apiVersion, data, meta }`}</span> · erreurs : <span className="mono">{`{ ok: false, error: { status, message, details } }`}</span>.
          Les montants sont numériques (3 décimales) en dinars tunisiens, les dates au format <span className="mono">AAAA-MM-JJ</span>. Pagination via
          <span className="mono"> ?page=1&limit=25</span> avec <span className="mono">meta.total / pages / hasNext</span>. Codes HTTP : 200, 201,
          400, 401, 409, 422, 500.
        </Alert>
      </div>

      <Card className="mt-4" title="Chaîne documentaire et impacts" subtitle="Règles métier appliquées par le backend" bodyClassName="card-body">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { t: "Ventes", d: "devis → commande_client → bl → facture → avoir", i: "BL, facture et avoir impactent le stock." },
            { t: "Achats", d: "demande_achat → commande_fournisseur → reception → facture_fournisseur", i: "Réception = entrée en stock." },
            { t: "Règlements", d: "payments liés ou non à un document", i: "Statut payée / partiellement payée recalculé." },
            { t: "Production", d: "cut_orders + cut_pieces (+ offcuts)", i: "Clôture = sortie de stock des barres." },
          ].map((b) => (
            <div key={b.t} className="rounded-lg border border-line p-2.5">
              <div className="text-[12px] font-semibold">{b.t}</div>
              <div className="mono mt-1 text-[10px] leading-relaxed text-muted">{b.d}</div>
              <div className="mt-1 text-[10.5px] text-muted">{b.i}</div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
