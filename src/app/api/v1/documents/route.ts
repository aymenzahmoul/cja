import { db } from "@/db";
import { documents } from "@/db/schema";
import { getDocuments, getSettings } from "@/lib/data";
import { persistDocument } from "@/lib/documents";
import { handle, jsonOk, matches, paginate, pagination, readJson, searchTerm } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { documentSchema } from "@/lib/api/validation";
import { num, todayISO } from "@/lib/format";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const url = new URL(request.url);
    const p = pagination(url, 50);
    const q = searchTerm(url.searchParams.get("q"));
    const types = (url.searchParams.get("type") ?? "").split(",").filter(Boolean);
    const statut = url.searchParams.get("statut");
    const clientId = Number(url.searchParams.get("clientId") ?? 0);
    const supplierId = Number(url.searchParams.get("supplierId") ?? 0);
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const rows = await getDocuments();
    const filtered = rows
      .filter(
        (d) =>
          (!types.length || types.includes(d.type)) &&
          (!statut || d.statut === statut) &&
          (!clientId || d.clientId === clientId) &&
          (!supplierId || d.supplierId === supplierId) &&
          (!from || d.date >= from) &&
          (!to || d.date <= to) &&
          matches(q, d.numero, d.clientName, d.supplierName, d.notes, d.referenceExterne),
      )
      .map((d) => ({ ...d, reste: Math.max(0, num(d.totalTtc) - num(d.totalPaye)) }));
    const result = paginate(filtered, p);
    return jsonOk(serialize(result.data), {
      ...result.meta,
      totals: {
        ht: filtered.reduce((s, d) => s + num(d.totalHt), 0),
        tva: filtered.reduce((s, d) => s + num(d.totalTva), 0),
        ttc: filtered.reduce((s, d) => s + num(d.totalTtc), 0),
        reste: filtered.reduce((s, d) => s + Math.max(0, num(d.totalTtc) - num(d.totalPaye)), 0),
      },
    });
  });
}

export async function POST(request: Request) {
  return handle(request, async () => {
    const payload = documentSchema.parse(await readJson(request));
    const settings = await getSettings();
    const isInvoice = ["facture", "avoir"].includes(payload.type);
    const doc = await persistDocument({
      type: payload.type,
      date: payload.date ?? todayISO(),
      dateValidite: payload.dateValidite,
      dateEcheance: payload.dateEcheance,
      clientId: payload.clientId,
      supplierId: payload.supplierId,
      warehouseId: payload.warehouseId,
      referenceExterne: payload.referenceExterne,
      statut: payload.statut,
      sourceDocumentId: payload.sourceDocumentId,
      remiseGlobalePct: payload.remiseGlobalePct,
      timbre: payload.timbre > 0 ? payload.timbre : isInvoice ? num(settings.timbreFiscal) : 0,
      notes: payload.notes,
      conditions: payload.conditions,
      lines: payload.lines.map((l) => ({
        articleId: l.articleId ?? null,
        reference: l.reference ?? null,
        designation: l.designation,
        unite: l.unite,
        dimension: l.dimension ?? null,
        longueur: l.longueur ?? null,
        largeur: l.largeur ?? null,
        nombre: l.nombre ?? null,
        surMesure: l.surMesure,
        quantite: l.quantite,
        poids: l.poids,
        prixUnitaire: l.prixUnitaire,
        remisePct: l.remisePct,
        tva: l.tva,
      })),
    });
    const fresh = (await db.select().from(documents).where(eq(documents.id, doc.id)).limit(1))[0] ?? doc;
    return jsonOk(serialize(fresh), { created: true, stockApplied: fresh.stockApplied }, 201);
  });
}
