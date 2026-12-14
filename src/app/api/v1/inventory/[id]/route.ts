import { db } from "@/db";
import { inventoryLines, inventorySessions } from "@/db/schema";
import { getInventoryLines } from "@/lib/data";
import { handle, jsonError, jsonOk, readJson, routeId } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { inventoryCountsSchema } from "@/lib/api/validation";
import { num } from "@/lib/format";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const sessionId = routeId(id);
    const session = (await db.select().from(inventorySessions).where(eq(inventorySessions.id, sessionId)).limit(1))[0];
    if (!session) return jsonError("Session d'inventaire introuvable.", 404);
    const lines = await getInventoryLines(sessionId);
    const ecarts = lines.filter((l) => Math.abs(num(l.line.ecart)) > 0.0005);
    return jsonOk(
      serialize({ session, lines: lines.map((l) => ({ ...l.line, reference: l.reference, designation: l.designation, unite: l.unite })) }),
      { lignes: lines.length, ecarts: ecarts.length },
    );
  });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const sessionId = routeId(id);
    const session = (await db.select().from(inventorySessions).where(eq(inventorySessions.id, sessionId)).limit(1))[0];
    if (!session) return jsonError("Session d'inventaire introuvable.", 404);
    if (session.statut === "valide") return jsonError("Inventaire déjà validé : modification impossible.", 409);
    const { counts } = inventoryCountsSchema.parse(await readJson(request));
    const lines = await db.select().from(inventoryLines).where(eq(inventoryLines.sessionId, sessionId));
    let updated = 0;
    for (const count of counts) {
      const line = lines.find((l) => l.articleId === count.articleId);
      if (!line) continue;
      await db
        .update(inventoryLines)
        .set({
          quantitePhysique: count.quantitePhysique.toFixed(3),
          ecart: (count.quantitePhysique - num(line.quantiteTheorique)).toFixed(3),
        })
        .where(eq(inventoryLines.id, line.id));
      updated++;
    }
    return jsonOk(serialize(session), { updated, ignored: counts.length - updated });
  });
}
