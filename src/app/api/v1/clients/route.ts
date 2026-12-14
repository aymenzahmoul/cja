import { db } from "@/db";
import { clients } from "@/db/schema";
import { getClientStats, getClients } from "@/lib/data";
import { handle, jsonOk, matches, paginate, pagination, readJson, searchTerm } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { clientSchema } from "@/lib/api/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const url = new URL(request.url);
    const p = pagination(url);
    const q = searchTerm(url.searchParams.get("q"));
    const categorie = url.searchParams.get("categorie");
    const niveau = url.searchParams.get("niveauPrix");
    const actif = url.searchParams.get("actif");
    const sort = url.searchParams.get("sort") ?? "raisonSociale";
    const dir = url.searchParams.get("dir") === "desc" ? -1 : 1;

    const [rows, stats] = await Promise.all([getClients(), getClientStats()]);
    const enriched = rows
      .filter(
        (c) =>
          matches(q, c.code, c.raisonSociale, c.matriculeFiscal, c.ville, c.telephone, c.email, c.contactNom) &&
          (!categorie || c.categorie === categorie) &&
          (!niveau || c.niveauPrix === niveau) &&
          (actif === null || String(c.actif) === actif),
      )
      .map((c) => {
        const s = stats.get(c.id);
        return {
          ...c,
          encours: { caTtc: s?.caTtc ?? 0, encaisse: s?.encaisse ?? 0, avoirs: s?.avoirs ?? 0, solde: s?.solde ?? 0, factures: s?.nbFactures ?? 0 },
        };
      });

    enriched.sort((a, b) => {
      if (sort === "encours") return (a.encours.solde - b.encours.solde) * dir;
      if (sort === "createdAt") return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
      if (sort === "code") return a.code.localeCompare(b.code) * dir;
      return a.raisonSociale.localeCompare(b.raisonSociale) * dir;
    });

    const result = paginate(enriched, p);
    return jsonOk(serialize(result.data), result.meta);
  });
}

export async function POST(request: Request) {
  return handle(request, async () => {
    const payload = clientSchema.parse(await readJson(request));
    const count = (await db.select({ id: clients.id }).from(clients)).length + 1;
    const rows = await db
      .insert(clients)
      .values({
        code: payload.code ?? `CLI-${String(count).padStart(4, "0")}`,
        raisonSociale: payload.raisonSociale,
        categorie: payload.categorie,
        niveauPrix: payload.niveauPrix,
        matriculeFiscal: payload.matriculeFiscal,
        adresse: payload.adresse,
        ville: payload.ville,
        telephone: payload.telephone,
        email: payload.email,
        contactNom: payload.contactNom,
        conditionsPaiement: payload.conditionsPaiement,
        plafondCredit: payload.plafondCredit.toFixed(3),
        notes: payload.notes,
        actif: payload.actif,
      })
      .returning();
    return jsonOk(serialize(rows[0]), { created: true }, 201);
  });
}
