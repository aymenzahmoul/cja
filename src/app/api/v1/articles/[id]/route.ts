import { db } from "@/db";
import { articles, priceHistory } from "@/db/schema";
import { getArticleMovements, getPriceHistory, getStockOverview } from "@/lib/data";
import { handle, jsonError, jsonOk, readJson, routeId } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { articlePatchSchema } from "@/lib/api/validation";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const articleId = routeId(id);
    const rows = await db.select().from(articles).where(eq(articles.id, articleId)).limit(1);
    if (!rows.length) return jsonError("Article introuvable.", 404);
    const [stockData, history, movements] = await Promise.all([
      getStockOverview(),
      getPriceHistory(articleId),
      getArticleMovements(articleId),
    ]);
    return jsonOk(
      serialize({
        article: rows[0],
        stock: stockData.rows.find((r) => r.articleId === articleId) ?? null,
        priceHistory: history,
        movements,
      }),
    );
  });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const articleId = routeId(id);
    const payload = articlePatchSchema.parse(await readJson(request));
    const before = (await db.select().from(articles).where(eq(articles.id, articleId)).limit(1))[0];
    if (!before) return jsonError("Article introuvable.", 404);
    const patch: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(payload)) {
      if (value === undefined) continue;
      if (["longueurStandard"].includes(key)) patch[key] = Number(value).toFixed(1);
      else if (["poidsParMetre"].includes(key)) patch[key] = Number(value).toFixed(4);
      else if (["tva"].includes(key)) patch[key] = Number(value).toFixed(2);
      else if (["prixAchat", "prixGros", "prixDemiGros", "prixDetail", "seuilMin"].includes(key)) patch[key] = Number(value).toFixed(3);
      else patch[key] = value;
    }
    if (!Object.keys(patch).length) return jsonError("Aucun champ à mettre à jour.", 400);
    const rows = await db.update(articles).set(patch).where(eq(articles.id, articleId)).returning();

    const levels: [string, string, string][] = [
      ["gros", String(before.prixGros), String(patch.prixGros ?? before.prixGros)],
      ["demi_gros", String(before.prixDemiGros), String(patch.prixDemiGros ?? before.prixDemiGros)],
      ["detail", String(before.prixDetail), String(patch.prixDetail ?? before.prixDetail)],
    ];
    const changes = levels.filter(([, oldP, newP]) => Number(oldP) !== Number(newP));
    if (changes.length) {
      await db.insert(priceHistory).values(
        changes.map(([niveau, oldP, newP]) => ({
          articleId,
          niveau,
          ancienPrix: Number(oldP).toFixed(3),
          nouveauPrix: Number(newP).toFixed(3),
          motif: "Mise à jour via API REST",
        })),
      );
    }
    return jsonOk(serialize(rows[0]), { priceHistoryEntries: changes.length });
  });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const articleId = routeId(id);
    const rows = await db.update(articles).set({ actif: false }).where(eq(articles.id, articleId)).returning();
    if (!rows.length) return jsonError("Article introuvable.", 404);
    return jsonOk(serialize(rows[0]), { deleted: false, deactivated: true, reason: "Historique et stock conservés." });
  });
}
