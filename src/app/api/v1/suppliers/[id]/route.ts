import { db } from "@/db";
import { documents, suppliers } from "@/db/schema";
import { getSupplierDetail } from "@/lib/data";
import { handle, jsonError, jsonOk, readJson, routeId } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { supplierPatchSchema } from "@/lib/api/validation";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const detail = await getSupplierDetail(routeId(id));
    if (!detail) return jsonError("Fournisseur introuvable.", 404);
    return jsonOk(serialize(detail));
  });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const supplierId = routeId(id);
    const payload = supplierPatchSchema.parse(await readJson(request));
    const patch = Object.fromEntries(Object.entries(payload).filter(([, v]) => v !== undefined));
    if (!Object.keys(patch).length) return jsonError("Aucun champ à mettre à jour.", 400);
    const rows = await db.update(suppliers).set(patch).where(eq(suppliers.id, supplierId)).returning();
    if (!rows.length) return jsonError("Fournisseur introuvable.", 404);
    return jsonOk(serialize(rows[0]));
  });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const supplierId = routeId(id);
    const linked = await db.select({ id: documents.id }).from(documents).where(eq(documents.supplierId, supplierId)).limit(1);
    if (linked.length) {
      const rows = await db.update(suppliers).set({ actif: false }).where(eq(suppliers.id, supplierId)).returning();
      if (!rows.length) return jsonError("Fournisseur introuvable.", 404);
      return jsonOk(serialize(rows[0]), { deleted: false, deactivated: true });
    }
    const rows = await db.delete(suppliers).where(eq(suppliers.id, supplierId)).returning();
    if (!rows.length) return jsonError("Fournisseur introuvable.", 404);
    return jsonOk({ id: supplierId }, { deleted: true });
  });
}
