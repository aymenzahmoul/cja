import { db } from "@/db";
import { offcuts } from "@/db/schema";
import { handle, jsonError, jsonOk, readJson, routeId } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { offcutPatchSchema } from "@/lib/api/validation";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const rows = await db.select().from(offcuts).where(eq(offcuts.id, routeId(id))).limit(1);
    if (!rows.length) return jsonError("Chute introuvable.", 404);
    return jsonOk(serialize(rows[0]));
  });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const payload = offcutPatchSchema.parse(await readJson(request));
    const patch: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(payload)) {
      if (value === undefined) continue;
      if (key === "longueur" || key === "largeur") patch[key] = value != null ? Number(value).toFixed(1) : null;
      else patch[key] = value;
    }
    if (!Object.keys(patch).length) return jsonError("Aucun champ à mettre à jour.", 400);
    const rows = await db.update(offcuts).set(patch).where(eq(offcuts.id, routeId(id))).returning();
    if (!rows.length) return jsonError("Chute introuvable.", 404);
    return jsonOk(serialize(rows[0]));
  });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const rows = await db.delete(offcuts).where(eq(offcuts.id, routeId(id))).returning();
    if (!rows.length) return jsonError("Chute introuvable.", 404);
    return jsonOk({ id: Number(id) }, { deleted: true });
  });
}
