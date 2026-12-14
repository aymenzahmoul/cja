import { getReceivables } from "@/lib/data";
import { handle, jsonOk } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const data = await getReceivables();
    return jsonOk(serialize({ clients: data.clients, invoices: data.invoices }), {
      totals: {
        encours: data.totalRest,
        echu: data.totalRetard,
        plus60j: data.totalEchu90,
        nbEnRetard: data.nbEnRetard,
        facturesOuvertes: data.facturesOuvertes,
      },
    });
  });
}
