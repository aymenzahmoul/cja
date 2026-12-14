import { db } from "@/db";
import { documentLines, documents, payments } from "@/db/schema";
import { getDocumentDetail } from "@/lib/data";
import { applyStockToDocument } from "@/lib/documents";
import { handle, jsonError, jsonOk, readJson, routeId } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { documentPatchSchema } from "@/lib/api/validation";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

const STOCK_STATUSES = ["livre", "emise", "receptionne"];

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const detail = await getDocumentDetail(routeId(id));
    if (!detail) return jsonError("Document introuvable.", 404);
    return jsonOk(serialize(detail));
  });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const documentId = routeId(id);
    const payload = documentPatchSchema.parse(await readJson(request));
    const patch: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(payload)) {
      if (value === undefined) continue;
      if (key === "remiseGlobalePct") patch[key] = Number(value).toFixed(2);
      else if (key === "timbre") patch[key] = Number(value).toFixed(3);
      else patch[key] = value;
    }
    if (!Object.keys(patch).length) return jsonError("Aucun champ à mettre à jour.", 400);
    const rows = await db.update(documents).set(patch).where(eq(documents.id, documentId)).returning();
    if (!rows.length) return jsonError("Document introuvable.", 404);
    let stockApplied = rows[0].stockApplied;
    if (payload.statut && STOCK_STATUSES.includes(payload.statut)) {
      stockApplied = (await applyStockToDocument(documentId)) || rows[0].stockApplied;
    }
    const fresh = (await db.select().from(documents).where(eq(documents.id, documentId)).limit(1))[0];
    return jsonOk(serialize(fresh), { stockApplied });
  });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const documentId = routeId(id);
    const doc = (await db.select().from(documents).where(eq(documents.id, documentId)).limit(1))[0];
    if (!doc) return jsonError("Document introuvable.", 404);
    if (doc.stockApplied) return jsonError("Document déjà mouvementé en stock : annulez-le au lieu de le supprimer.", 409);
    await db.delete(documentLines).where(eq(documentLines.documentId, documentId));
    await db.delete(payments).where(eq(payments.documentId, documentId));
    await db.delete(documents).where(eq(documents.id, documentId));
    return jsonOk({ id: documentId, numero: doc.numero }, { deleted: true });
  });
}
