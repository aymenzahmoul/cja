import { db } from "@/db";
import { suppliers } from "@/db/schema";
import { getSupplierStats, getSuppliers } from "@/lib/data";
import { handle, jsonOk, matches, paginate, pagination, readJson, searchTerm } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { supplierSchema } from "@/lib/api/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const url = new URL(request.url);
    const p = pagination(url);
    const q = searchTerm(url.searchParams.get("q"));
    const actif = url.searchParams.get("actif");
    const [rows, stats] = await Promise.all([getSuppliers(), getSupplierStats()]);
    const enriched = rows
      .filter((s) => matches(q, s.code, s.raisonSociale, s.ville, s.matriculeFiscal, s.email) && (actif === null || String(s.actif) === actif))
      .map((s) => ({ ...s, solde: stats.get(s.id) ?? { achats: 0, paye: 0, solde: 0, nb: 0 } }))
      .sort((a, b) => a.raisonSociale.localeCompare(b.raisonSociale));
    const result = paginate(enriched, p);
    return jsonOk(serialize(result.data), result.meta);
  });
}

export async function POST(request: Request) {
  return handle(request, async () => {
    const payload = supplierSchema.parse(await readJson(request));
    const count = (await db.select({ id: suppliers.id }).from(suppliers)).length + 1;
    const rows = await db
      .insert(suppliers)
      .values({
        code: payload.code ?? `FRN-${String(count).padStart(4, "0")}`,
        raisonSociale: payload.raisonSociale,
        matriculeFiscal: payload.matriculeFiscal,
        adresse: payload.adresse,
        ville: payload.ville,
        telephone: payload.telephone,
        email: payload.email,
        contactNom: payload.contactNom,
        delaiLivraison: payload.delaiLivraison,
        conditionsAchat: payload.conditionsAchat,
        notes: payload.notes,
        actif: payload.actif,
      })
      .returning();
    return jsonOk(serialize(rows[0]), { created: true }, 201);
  });
}
