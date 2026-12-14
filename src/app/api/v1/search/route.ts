import { getArticles, getClients, getDocuments, getSuppliers } from "@/lib/data";
import { handle, jsonError, jsonOk, matches, searchTerm } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { num } from "@/lib/format";

export const dynamic = "force-dynamic";

/** Recherche globale multi-entités (clients, fournisseurs, articles, documents). */
export async function GET(request: Request) {
  return handle(request, async () => {
    const url = new URL(request.url);
    const q = searchTerm(url.searchParams.get("q"));
    if (q.length < 2) return jsonError("Le paramètre q doit contenir au moins 2 caractères.", 400);
    const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") ?? 10) || 10));
    const [clients, suppliers, articles, documents] = await Promise.all([
      getClients(),
      getSuppliers(),
      getArticles(),
      getDocuments(),
    ]);

    const results = {
      clients: clients
        .filter((c) => matches(q, c.code, c.raisonSociale, c.matriculeFiscal, c.telephone, c.email, c.ville))
        .slice(0, limit)
        .map((c) => ({ id: c.id, label: c.raisonSociale, code: c.code, meta: `${c.ville ?? ""} · ${c.categorie}`, href: `/clients/${c.id}` })),
      suppliers: suppliers
        .filter((s) => matches(q, s.code, s.raisonSociale, s.matriculeFiscal, s.telephone, s.email, s.ville))
        .slice(0, limit)
        .map((s) => ({ id: s.id, label: s.raisonSociale, code: s.code, meta: s.ville ?? "", href: `/fournisseurs/${s.id}` })),
      articles: articles
        .filter((a) => matches(q, a.reference, a.designation, a.dimension, a.emplacement))
        .slice(0, limit)
        .map((a) => ({ id: a.id, label: a.designation, code: a.reference, meta: `${a.famille} · ${a.unite}`, href: `/articles/${a.id}` })),
      documents: documents
        .filter((d) => matches(q, d.numero, d.referenceExterne, d.notes, d.clientName, d.supplierName))
        .slice(0, limit)
        .map((d) => ({
          id: d.id,
          label: d.numero,
          code: d.numero,
          meta: `${d.type} · ${d.clientName ?? d.supplierName ?? ""} · ${num(d.totalTtc).toFixed(3)} TND`,
          href: `${["demande_achat", "commande_fournisseur", "reception", "facture_fournisseur"].includes(d.type) ? "/achats" : "/ventes"}/${d.id}`,
        })),
    };
    const total = Object.values(results).reduce((s, arr) => s + arr.length, 0);
    return jsonOk(serialize(results), { query: q, total, limit });
  });
}
