import { requirePermission } from "@/lib/auth";
import { Badge, Button, Card, PageHeader, Tabs } from "@/components/ds";
import { ENDPOINT_BY_GROUP, ENDPOINTS } from "@/lib/api/catalog";

export const dynamic = "force-dynamic";

const METHOD_TONE: Record<string, "green" | "blue" | "amber" | "red"> = {
  GET: "green",
  POST: "blue",
  PATCH: "amber",
  DELETE: "red",
};

export default async function EndpointsPage() {
  await requirePermission("technique");
  return (
    <>
      <PageHeader
        eyebrow="Backend · Référence"
        title="Endpoints REST"
        subtitle="Contrat complet du backend : méthode, chemin, paramètres, corps de requête et règles métier. Base URL : /api/v1 — authentification optionnelle par en-tête x-api-key."
      >
        <Button href="/api/v1/openapi" variant="outline" target="_blank" icon="file">
          OpenAPI JSON
        </Button>
        <Button href="/developpement" variant="primary" icon="chart">
          Console de test
        </Button>
      </PageHeader>

      <Tabs
        items={[
          { href: "/developpement", label: "Vue d'ensemble", active: false },
          { href: "/developpement/endpoints", label: "Endpoints", active: true, count: ENDPOINTS.length },
          { href: "/api/v1", label: "Index JSON", active: false },
        ]}
      />

      <div className="space-y-4">
        {ENDPOINT_BY_GROUP.filter((g) => g.endpoints.length > 0).map((group) => (
          <Card key={group.key} title={group.label} subtitle={`${group.endpoints.length} endpoint(s)`} bodyClassName="">
            <ul className="divide-y divide-line">
              {group.endpoints.map((ep) => (
                <li key={`${ep.method}-${ep.path}`} className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={METHOD_TONE[ep.method]}>{ep.method}</Badge>
                    <code className="mono rounded bg-canvas px-1.5 py-0.5 text-[11.5px] font-semibold">{ep.path}</code>
                    <span className="text-[12px] font-semibold">{ep.summary}</span>
                  </div>
                  <p className="mt-1 text-[11.5px] text-muted">{ep.description}</p>
                  {ep.params?.length ? (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {ep.params.map((p) => (
                        <span key={p} className="mono rounded border border-line px-1.5 py-0.5 text-[10px] text-muted">
                          {p}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {ep.body ? (
                    <pre className="code-block mt-2 max-h-40 overflow-auto">{ep.body}</pre>
                  ) : null}
                  {ep.response ? <div className="mono mt-1.5 text-[10.5px] text-muted">→ {ep.response}</div> : null}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <Card className="mt-4" title="Codes de retour" subtitle="Comportement homogène sur tous les endpoints" bodyClassName="">
        <table className="tbl">
          <thead>
            <tr><th>Code</th><th>Cas</th><th>Corps</th></tr>
          </thead>
          <tbody>
            {[
              ["200", "Lecture ou mise à jour réussie", "{ ok: true, data, meta? }"],
              ["201", "Création (client, document, mouvement…)", "{ ok: true, data, meta: { created: true } }"],
              ["400", "Règle métier violée (conversion invalide, quantité nulle…)", "{ ok: false, error: { status, message } }"],
              ["401", "ERP_API_KEY configurée et clé absente/erronée", "{ ok: false, error: { message } }"],
              ["404", "Ressource inexistante", "{ ok: false, error: { message } }"],
              ["409", "Suppression refusée (document déjà mouvementé)", "{ ok: false, error: { message } }"],
              ["422", "Validation zod échouée", "{ ok: false, error: { details: [{ path, message }] } }"],
            ].map(([code, cas, body]) => (
              <tr key={code}>
                <td><Badge tone={code.startsWith("2") ? "green" : code === "409" || code === "422" ? "amber" : "red"}>{code}</Badge></td>
                <td className="text-[11.5px]">{cas}</td>
                <td className="mono text-[10.5px] text-muted">{body}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
