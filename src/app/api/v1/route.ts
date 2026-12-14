import { db } from "@/db";
import { API_KEY_CONFIGURED, API_VERSION, handle, jsonOk } from "@/lib/api/http";
import { API_GROUPS, ENDPOINTS } from "@/lib/api/catalog";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const counts = await db.execute<{ clients: string; articles: string; documents: string; payments: string }>(sql`
      select
        (select count(*) from clients)::text as clients,
        (select count(*) from articles)::text as articles,
        (select count(*) from documents)::text as documents,
        (select count(*) from payments)::text as payments
    `);
    const row = counts.rows?.[0] ?? { clients: "0", articles: "0", documents: "0", payments: "0" };
    return jsonOk(
      {
        name: "Comptoir Jerba d'Aluminium — ERP API",
        apiVersion: API_VERSION,
        authentication: API_KEY_CONFIGURED() ? "x-api-key requise" : "ouverte (définir ERP_API_KEY pour restreindre)",
        currency: "TND",
        decimals: 3,
        endpoints: ENDPOINTS.length,
        resources: API_GROUPS.map((g) => ({
          group: g.key,
          label: g.label,
          endpoints: ENDPOINTS.filter((e) => e.group === g.key).map((e) => `${e.method} ${e.path}`),
        })),
      },
      {
        database: {
          clients: Number(row.clients),
          articles: Number(row.articles),
          documents: Number(row.documents),
          payments: Number(row.payments),
        },
        documentation: "/developpement",
        openapi: "/api/v1/openapi",
      },
    );
  });
}

export const OPTIONS = () => new Response(null, { status: 204 });
