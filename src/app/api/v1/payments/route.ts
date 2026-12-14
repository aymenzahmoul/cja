import { db } from "@/db";
import { payments } from "@/db/schema";
import { getPayments } from "@/lib/data";
import { refreshPaymentStatus } from "@/lib/documents";
import { handle, jsonOk, matches, paginate, pagination, readJson, searchTerm } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { paymentSchema } from "@/lib/api/validation";
import { num, todayISO } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const url = new URL(request.url);
    const p = pagination(url, 50);
    const q = searchTerm(url.searchParams.get("q"));
    const sens = url.searchParams.get("sens");
    const mode = url.searchParams.get("mode");
    const statut = url.searchParams.get("statut");
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const clientId = Number(url.searchParams.get("clientId") ?? 0);
    const supplierId = Number(url.searchParams.get("supplierId") ?? 0);
    const rows = await getPayments();
    const filtered = rows
      .filter(
        (r) =>
          (!sens || r.payment.sens === sens) &&
          (!mode || r.payment.mode === mode) &&
          (!statut || r.payment.statut === statut) &&
          (!from || r.payment.date >= from) &&
          (!to || r.payment.date <= to) &&
          (!clientId || r.payment.clientId === clientId) &&
          (!supplierId || r.payment.supplierId === supplierId) &&
          matches(q, r.payment.reference, r.clientName, r.supplierName, r.docNumero),
      )
      .map((r) => ({ ...r.payment, clientName: r.clientName, supplierName: r.supplierName, documentNumero: r.docNumero }));
    const result = paginate(filtered, p);
    return jsonOk(serialize(result.data), {
      ...result.meta,
      totals: {
        encaissements: rows.filter((r) => r.payment.sens === "encaissement").reduce((s, r) => s + num(r.payment.montant), 0),
        decaissements: rows.filter((r) => r.payment.sens === "decaissement").reduce((s, r) => s + num(r.payment.montant), 0),
      },
    });
  });
}

export async function POST(request: Request) {
  return handle(request, async () => {
    const payload = paymentSchema.parse(await readJson(request));
    const rows = await db
      .insert(payments)
      .values({
        date: payload.date ?? todayISO(),
        sens: payload.sens,
        mode: payload.mode,
        montant: payload.montant.toFixed(3),
        clientId: payload.sens === "encaissement" ? (payload.clientId ?? null) : null,
        supplierId: payload.sens === "decaissement" ? (payload.supplierId ?? null) : null,
        documentId: payload.documentId ?? null,
        reference: payload.reference,
        echeance: payload.echeance,
        statut: payload.statut,
        notes: payload.notes,
      })
      .returning();
    if (payload.documentId) await refreshPaymentStatus(payload.documentId);
    return jsonOk(serialize(rows[0]), { created: true }, 201);
  });
}
