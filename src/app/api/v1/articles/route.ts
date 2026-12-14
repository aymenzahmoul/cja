import { db } from "@/db";
import { articles } from "@/db/schema";
import { getArticles, getStockOverview } from "@/lib/data";
import { handle, jsonOk, matches, paginate, pagination, readJson, searchTerm } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { articleSchema } from "@/lib/api/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const url = new URL(request.url);
    const p = pagination(url, 50);
    const q = searchTerm(url.searchParams.get("q"));
    const famille = url.searchParams.get("famille");
    const unite = url.searchParams.get("unite");
    const actif = url.searchParams.get("actif");
    const lowStock = url.searchParams.get("lowStock") === "1";
    const [rows, stockData] = await Promise.all([getArticles(), getStockOverview()]);
    const stockMap = new Map(stockData.rows.map((r) => [r.articleId, r]));

    const enriched = rows
      .filter((a) => {
        const stock = stockMap.get(a.id);
        return (
          matches(q, a.reference, a.designation, a.dimension, a.emplacement) &&
          (!famille || a.famille === famille) &&
          (!unite || a.unite === unite) &&
          (actif === null || String(a.actif) === actif) &&
          (!lowStock || (stock?.total ?? 0) <= Number(a.seuilMin))
        );
      })
      .map((a) => {
        const s = stockMap.get(a.id);
        return { ...a, stock: { total: s?.total ?? 0, valeur: s?.valeur ?? 0, parDepot: s?.warehouses ?? [] } };
      });

    const result = paginate(enriched, p);
    return jsonOk(serialize(result.data), result.meta);
  });
}

export async function POST(request: Request) {
  return handle(request, async () => {
    const payload = articleSchema.parse(await readJson(request));
    const existing = await db.select({ id: articles.id }).from(articles).limit(1);
    void existing;
    const rows = await db
      .insert(articles)
      .values({
        reference: payload.reference,
        serie: payload.serie,
        designation: payload.designation,
        famille: payload.famille,
        unite: payload.unite,
        dimension: payload.dimension,
        longueurStandard: payload.longueurStandard.toFixed(1),
        poidsParMetre: payload.poidsParMetre.toFixed(4),
        prixAchat: payload.prixAchat.toFixed(3),
        prixGros: payload.prixGros.toFixed(3),
        prixDemiGros: payload.prixDemiGros.toFixed(3),
        prixDetail: payload.prixDetail.toFixed(3),
        tva: payload.tva.toFixed(2),
        seuilMin: payload.seuilMin.toFixed(3),
        emplacement: payload.emplacement,
        actif: payload.actif,
        notes: payload.notes,
      })
      .returning();
    return jsonOk(serialize(rows[0]), { created: true }, 201);
  });
}
