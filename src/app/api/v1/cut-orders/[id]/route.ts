import { db } from "@/db";
import { cutOrders, stock, stockMovements } from "@/db/schema";
import { getCutOrder } from "@/lib/data";
import { handle, jsonError, jsonOk, readJson, routeId } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { cutOrderPatchSchema } from "@/lib/api/validation";
import { num, optimizeBars, r3, todayISO } from "@/lib/format";
import { and, eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const order = await getCutOrder(routeId(id));
    if (!order) return jsonError("Ordre de découpe introuvable.", 404);
    const plan = optimizeBars(
      order.pieces.map((p) => ({ designation: p.designation, longueur: num(p.longueur), quantite: p.quantite })),
      num(order.longueurBarre) || 6000,
    );
    return jsonOk(serialize({ order, plan }), { barres: plan.barCount, rendement: plan.yieldPct });
  });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const orderId = routeId(id);
    const payload = cutOrderPatchSchema.parse(await readJson(request));
    const order = (await db.select().from(cutOrders).where(eq(cutOrders.id, orderId)).limit(1))[0];
    if (!order) return jsonError("Ordre de découpe introuvable.", 404);

    const patch: Record<string, unknown> = {};
    if (payload.statut) patch.statut = payload.statut;
    if (payload.nombreBarres) patch.nombreBarres = payload.nombreBarres;
    if (payload.operateur !== undefined) patch.operateur = payload.operateur;
    if (payload.notes !== undefined) patch.notes = payload.notes;
    if (payload.margeChute !== undefined) patch.margeChute = payload.margeChute.toFixed(2);
    if (!Object.keys(patch).length) return jsonError("Aucun champ à mettre à jour.", 400);

    const rows = await db.update(cutOrders).set(patch).where(eq(cutOrders.id, orderId)).returning();
    let consommation: { quantite: number; deja: boolean } | null = null;

    if (payload.statut === "termine") {
      const already = await db
        .select({ id: stockMovements.id })
        .from(stockMovements)
        .where(and(eq(stockMovements.documentRef, order.numero), eq(stockMovements.type, "sortie")))
        .limit(1);
      if (already.length) {
        consommation = { quantite: 0, deja: true };
      } else {
        const qte = r3((num(rows[0].nombreBarres) * num(rows[0].longueurBarre)) / 1000);
        if (qte > 0) {
          await db
            .insert(stock)
            .values({ articleId: order.articleId, warehouseId: order.warehouseId, quantite: (-qte).toFixed(3) })
            .onConflictDoUpdate({
              target: [stock.articleId, stock.warehouseId],
              set: { quantite: sql`${stock.quantite} - ${qte.toFixed(3)}`, updatedAt: new Date() },
            });
          await db.insert(stockMovements).values({
            date: todayISO(),
            type: "sortie",
            articleId: order.articleId,
            warehouseId: order.warehouseId,
            quantite: (-qte).toFixed(3),
            motif: `Consommation atelier — ${rows[0].nombreBarres} barre(s) de ${num(rows[0].longueurBarre)} mm (API)`,
            documentRef: order.numero,
          });
        }
        consommation = { quantite: qte, deja: false };
      }
    }

    return jsonOk(serialize(rows[0]), { consommation });
  });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const orderId = routeId(id);
    const order = (await db.select().from(cutOrders).where(eq(cutOrders.id, orderId)).limit(1))[0];
    if (!order) return jsonError("Ordre de découpe introuvable.", 404);
    if (order.statut === "termine") return jsonError("Ordre terminé : suppression impossible.", 409);
    await db.delete(cutOrders).where(eq(cutOrders.id, orderId));
    return jsonOk({ id: orderId, numero: order.numero }, { deleted: true });
  });
}
