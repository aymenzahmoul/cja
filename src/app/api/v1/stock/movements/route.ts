import { db } from "@/db";
import { stock, stockMovements } from "@/db/schema";
import { getMovements } from "@/lib/data";
import { handle, jsonOk, matches, paginate, pagination, readJson, searchTerm } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { movementSchema } from "@/lib/api/validation";
import { sql } from "drizzle-orm";
import { todayISO } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const url = new URL(request.url);
    const p = pagination(url, 50);
    const q = searchTerm(url.searchParams.get("q"));
    const type = url.searchParams.get("type");
    const articleId = Number(url.searchParams.get("articleId") ?? 0);
    const warehouseId = Number(url.searchParams.get("warehouseId") ?? 0);
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const rows = await getMovements(1000);
    const filtered = rows.filter(
      (m) =>
        (!type || m.movement.type === type) &&
        (!articleId || m.movement.articleId === articleId) &&
        (!warehouseId || m.movement.warehouseId === warehouseId) &&
        (!from || m.movement.date >= from) &&
        (!to || m.movement.date <= to) &&
        matches(q, m.reference, m.designation, m.movement.motif, m.movement.documentRef),
    );
    const result = paginate(filtered.map((m) => ({ ...m.movement, article: m.reference, designation: m.designation, warehouse: m.warehouse, unite: m.unite })), p);
    return jsonOk(serialize(result.data), result.meta);
  });
}

export async function POST(request: Request) {
  return handle(request, async () => {
    const payload = movementSchema.parse(await readJson(request));
    const date = payload.date ?? todayISO();
    const quantite = Math.abs(payload.quantite);
    if (quantite === 0) throw new Error("La quantité ne peut pas être nulle.");

    const applyDelta = async (warehouseId: number, delta: number) => {
      await db
        .insert(stock)
        .values({ articleId: payload.articleId, warehouseId, quantite: delta.toFixed(3) })
        .onConflictDoUpdate({
          target: [stock.articleId, stock.warehouseId],
          set: { quantite: sql`${stock.quantite} + ${delta.toFixed(3)}`, updatedAt: new Date() },
        });
    };

    const entries: (typeof stockMovements.$inferInsert)[] = [];
    if (payload.type === "transfert") {
      if (!payload.warehouseDestId) throw new Error("warehouseDestId est obligatoire pour un transfert.");
      await applyDelta(payload.warehouseId, -quantite);
      await applyDelta(payload.warehouseDestId, quantite);
      entries.push({
        date, type: "transfert", articleId: payload.articleId, warehouseId: payload.warehouseId,
        warehouseDestId: payload.warehouseDestId, quantite: (-quantite).toFixed(3),
        prixUnitaire: payload.prixUnitaire.toFixed(3), motif: payload.motif,
      });
      entries.push({
        date, type: "transfert", articleId: payload.articleId, warehouseId: payload.warehouseDestId,
        warehouseDestId: payload.warehouseId, quantite: quantite.toFixed(3),
        prixUnitaire: payload.prixUnitaire.toFixed(3), motif: payload.motif,
      });
    } else {
      const signed = payload.type === "sortie" ? -quantite : quantite;
      await applyDelta(payload.warehouseId, signed);
      entries.push({
        date, type: payload.type, articleId: payload.articleId, warehouseId: payload.warehouseId,
        quantite: signed.toFixed(3), prixUnitaire: payload.prixUnitaire.toFixed(3), motif: payload.motif,
      });
    }
    const inserted = await db.insert(stockMovements).values(entries).returning();
    return jsonOk(serialize(inserted), { created: true, entries: inserted.length }, 201);
  });
}
