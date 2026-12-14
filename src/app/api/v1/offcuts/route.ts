import { db } from "@/db";
import { offcuts } from "@/db/schema";
import { getOffcuts } from "@/lib/data";
import { handle, jsonOk, paginate, pagination, readJson } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { offcutSchema } from "@/lib/api/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const url = new URL(request.url);
    const p = pagination(url, 50);
    const statut = url.searchParams.get("statut");
    const articleId = Number(url.searchParams.get("articleId") ?? 0);
    const warehouseId = Number(url.searchParams.get("warehouseId") ?? 0);
    const rows = await getOffcuts();
    const filtered = rows
      .filter(
        (r) =>
          (!statut || r.offcut.statut === statut) &&
          (!articleId || r.offcut.articleId === articleId) &&
          (!warehouseId || r.offcut.warehouseId === warehouseId),
      )
      .map((r) => ({ ...r.offcut, articleReference: r.reference, designation: r.designation, warehouse: r.warehouse }));
    const result = paginate(filtered, p);
    return jsonOk(serialize(result.data), {
      ...result.meta,
      totals: {
        disponibles: filtered.filter((f) => f.statut === "disponible").reduce((s, f) => s + f.quantite, 0),
        metresDisponibles: Math.round(filtered.filter((f) => f.statut === "disponible").reduce((s, f) => s + (Number(f.longueur) / 1000) * f.quantite, 0) * 1000) / 1000,
      },
    });
  });
}

export async function POST(request: Request) {
  return handle(request, async () => {
    const payload = offcutSchema.parse(await readJson(request));
    const rows = await db
      .insert(offcuts)
      .values({
        articleId: payload.articleId,
        warehouseId: payload.warehouseId,
        longueur: payload.longueur.toFixed(1),
        largeur: payload.largeur != null ? payload.largeur.toFixed(1) : null,
        quantite: payload.quantite,
        statut: payload.statut,
        origine: payload.origine,
        cutOrderId: payload.cutOrderId ?? null,
      })
      .returning();
    return jsonOk(serialize(rows[0]), { created: true }, 201);
  });
}
