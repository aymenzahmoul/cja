import { db } from "@/db";
import { payments } from "@/db/schema";
import { refreshPaymentStatus } from "@/lib/documents";
import { handle, jsonError, jsonOk, readJson, routeId } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { paymentPatchSchema } from "@/lib/api/validation";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const rows = await db.select().from(payments).where(eq(payments.id, routeId(id))).limit(1);
    if (!rows.length) return jsonError("Règlement introuvable.", 404);
    return jsonOk(serialize(rows[0]));
  });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const paymentId = routeId(id);
    const payload = paymentPatchSchema.parse(await readJson(request));
    const patch = Object.fromEntries(Object.entries(payload).filter(([, v]) => v !== undefined));
    if (!Object.keys(patch).length) return jsonError("Aucun champ à mettre à jour.", 400);
    const rows = await db.update(payments).set(patch).where(eq(payments.id, paymentId)).returning();
    if (!rows.length) return jsonError("Règlement introuvable.", 404);
    if (rows[0].documentId) await refreshPaymentStatus(rows[0].documentId);
    return jsonOk(serialize(rows[0]));
  });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const paymentId = routeId(id);
    const rows = await db.delete(payments).where(eq(payments.id, paymentId)).returning();
    if (!rows.length) return jsonError("Règlement introuvable.", 404);
    if (rows[0].documentId) await refreshPaymentStatus(rows[0].documentId);
    return jsonOk({ id: paymentId }, { deleted: true });
  });
}
