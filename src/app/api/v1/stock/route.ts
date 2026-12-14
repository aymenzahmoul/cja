import { getStockAlerts, getStockOverview } from "@/lib/data";
import { handle, jsonOk, matches, searchTerm } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const url = new URL(request.url);
    const q = searchTerm(url.searchParams.get("q"));
    const famille = url.searchParams.get("famille");
    const warehouseId = Number(url.searchParams.get("warehouseId") ?? 0);
    const alertsOnly = url.searchParams.get("alertes") === "1";
    const [{ rows, warehouses }, alerts] = await Promise.all([getStockOverview(), getStockAlerts()]);
    const filtered = rows.filter(
      (r) => matches(q, r.reference, r.designation) && (!famille || r.famille === famille) && (!warehouseId || r.warehouses.some((w) => w.id === warehouseId)),
    );
    const selected = alertsOnly ? filtered.filter((r) => r.total <= r.seuilMin) : filtered;
    return jsonOk(serialize(selected), {
      warehouses,
      totals: {
        valeur: selected.reduce((s, r) => s + r.valeur, 0),
        references: selected.length,
        alertes: alerts.length,
      },
      alertes: serialize(alerts),
    });
  });
}
