import { db } from "@/db";
import { clients, documents } from "@/db/schema";
import { getClientDetail } from "@/lib/data";
import { handle, jsonError, jsonOk, readJson, routeId } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { clientPatchSchema } from "@/lib/api/validation";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const detail = await getClientDetail(routeId(id));
    if (!detail) return jsonError("Client introuvable.", 404);
    return jsonOk(
      serialize({
        client: detail.client,
        solde: detail.solde,
        caTtc: detail.caTtc,
        encaisse: detail.encaisse,
        avoirs: detail.avoirs,
        documents: detail.documents,
        payments: detail.payments,
        topArticles: detail.topArticles,
      }),
    );
  });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const clientId = routeId(id);
    const payload = clientPatchSchema.parse(await readJson(request));
    const patch: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(payload)) {
      if (value === undefined) continue;
      patch[key] = key === "plafondCredit" ? Number(value).toFixed(3) : value;
    }
    if (!Object.keys(patch).length) return jsonError("Aucun champ à mettre à jour.", 400);
    const rows = await db.update(clients).set(patch).where(eq(clients.id, clientId)).returning();
    if (!rows.length) return jsonError("Client introuvable.", 404);
    return jsonOk(serialize(rows[0]));
  });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const clientId = routeId(id);
    const linked = await db.select({ id: documents.id }).from(documents).where(eq(documents.clientId, clientId)).limit(1);
    if (linked.length) {
      const rows = await db.update(clients).set({ actif: false }).where(eq(clients.id, clientId)).returning();
      if (!rows.length) return jsonError("Client introuvable.", 404);
      return jsonOk(serialize(rows[0]), { deleted: false, deactivated: true, reason: "Documents existants : suppression logique." });
    }
    const rows = await db.delete(clients).where(eq(clients.id, clientId)).returning();
    if (!rows.length) return jsonError("Client introuvable.", 404);
    return jsonOk({ id: clientId }, { deleted: true });
  });
}
