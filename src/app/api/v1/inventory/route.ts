import { db } from "@/db";
import { inventoryLines, inventorySessions, stock } from "@/db/schema";
import { getInventoryLines, getInventorySessions } from "@/lib/data";
import { handle, jsonOk, readJson } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { inventorySchema } from "@/lib/api/validation";
import { todayISO } from "@/lib/format";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const sessions = await getInventorySessions();
    const withLines = [];
    for (const s of sessions) {
      const lines = await getInventoryLines(s.session.id);
      withLines.push({
        ...s.session,
        warehouse: s.warehouse,
        lines: lines.map((l) => ({ ...l.line, reference: l.reference, designation: l.designation, unite: l.unite })),
      });
    }
    return jsonOk(serialize(withLines), { total: withLines.length });
  });
}

export async function POST(request: Request) {
  return handle(request, async () => {
    const payload = inventorySchema.parse(await readJson(request));
    const year = new Date().getFullYear();
    const count = (await db.select({ id: inventorySessions.id }).from(inventorySessions)).length + 1;
    const rows = await db
      .insert(inventorySessions)
      .values({
        reference: `INV-${year}-${String(count).padStart(3, "0")}`,
        warehouseId: payload.warehouseId,
        date: payload.date ?? todayISO(),
        statut: "brouillon",
        notes: payload.notes,
      })
      .returning();
    const stockRows = await db.select().from(stock).where(eq(stock.warehouseId, payload.warehouseId));
    if (stockRows.length) {
      await db.insert(inventoryLines).values(
        stockRows.map((s) => {
          const counted = payload.counts?.find((c) => c.articleId === s.articleId)?.quantitePhysique;
          const theorique = Number(s.quantite);
          const physique = counted ?? theorique;
          return {
            sessionId: rows[0].id,
            articleId: s.articleId,
            quantiteTheorique: theorique.toFixed(3),
            quantitePhysique: physique.toFixed(3),
            ecart: (physique - theorique).toFixed(3),
          };
        }),
      );
    }
    return jsonOk(serialize(rows[0]), { created: true, lines: stockRows.length }, 201);
  });
}
