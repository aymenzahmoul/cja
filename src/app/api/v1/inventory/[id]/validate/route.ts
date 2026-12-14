import { db } from "@/db";
import { inventoryLines, inventorySessions, stock, stockMovements } from "@/db/schema";
import { handle, jsonError, jsonOk, routeId } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { num } from "@/lib/format";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const sessionId = routeId(id);
    const session = (await db.select().from(inventorySessions).where(eq(inventorySessions.id, sessionId)).limit(1))[0];
    if (!session) return jsonError("Session d'inventaire introuvable.", 404);
    if (session.statut === "valide") return jsonError("Inventaire déjà validé.", 409);
    const lines = await db.select().from(inventoryLines).where(eq(inventoryLines.sessionId, sessionId));
    let ajustements = 0;
    for (const line of lines) {
      const ecart = num(line.ecart);
      if (Math.abs(ecart) < 0.0005) continue;
      await db
        .insert(stock)
        .values({ articleId: line.articleId, warehouseId: session.warehouseId, quantite: line.quantitePhysique })
        .onConflictDoUpdate({
          target: [stock.articleId, stock.warehouseId],
          set: { quantite: line.quantitePhysique, updatedAt: new Date() },
        });
      await db.insert(stockMovements).values({
        date: session.date,
        type: "ajustement",
        articleId: line.articleId,
        warehouseId: session.warehouseId,
        quantite: ecart.toFixed(3),
        motif: `Inventaire ${session.reference} — écart constaté (API)`,
        documentRef: session.reference,
      });
      ajustements++;
    }
    const rows = await db.update(inventorySessions).set({ statut: "valide" }).where(eq(inventorySessions.id, sessionId)).returning();
    return jsonOk(serialize(rows[0]), { validated: true, ajustements, lignes: lines.length });
  });
}
