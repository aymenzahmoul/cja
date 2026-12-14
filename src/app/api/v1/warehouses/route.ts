import { db } from "@/db";
import { warehouses } from "@/db/schema";
import { getStockOverview, getWarehouses } from "@/lib/data";
import { handle, jsonOk, readJson } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { warehouseSchema } from "@/lib/api/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const [rows, stockData] = await Promise.all([getWarehouses(), getStockOverview()]);
    const enriched = rows.map((w) => {
      const lignes = stockData.rows
        .map((r) => {
          const depot = r.warehouses.find((x) => x.id === w.id);
          return depot && depot.quantite !== 0
            ? { articleId: r.articleId, reference: r.reference, designation: r.designation, unite: r.unite, quantite: depot.quantite }
            : null;
        })
        .filter(Boolean);
      const valeur = stockData.rows.reduce((s, r) => {
        const depot = r.warehouses.find((x) => x.id === w.id);
        return s + (depot?.quantite ?? 0) * r.prixAchat;
      }, 0);
      return { ...w, lignes: lignes.length, valeur: Math.round(valeur * 1000) / 1000, articles: lignes };
    });
    return jsonOk(serialize(enriched), { total: enriched.length });
  });
}

export async function POST(request: Request) {
  return handle(request, async () => {
    const payload = warehouseSchema.parse(await readJson(request));
    const count = (await db.select({ id: warehouses.id }).from(warehouses)).length + 1;
    const rows = await db
      .insert(warehouses)
      .values({
        code: payload.code ?? `DEP-${String(count).padStart(2, "0")}`,
        nom: payload.nom,
        type: payload.type,
        adresse: payload.adresse,
        actif: payload.actif,
      })
      .returning();
    return jsonOk(serialize(rows[0]), { created: true }, 201);
  });
}
