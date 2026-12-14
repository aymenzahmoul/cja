import Link from "next/link";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getArticles, getClients, getDocuments, getSuppliers } from "@/lib/data";
import { DOC_TYPES, UNITE_SHORT, amount, fmtDate, num } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  await requireUser(); // tous les rôles authentifiés
  const q = (sp.q ?? "").trim().toLowerCase();
  const hasQuery = q.length >= 2;

  const [clients, suppliers, articles, documents] = await Promise.all([
    getClients(),
    getSuppliers(),
    getArticles(),
    getDocuments(),
  ]);
  const test = (...fields: (string | null | undefined)[]) =>
    !hasQuery || fields.filter(Boolean).join(" ").toLowerCase().includes(q);

  const clientHits = clients.filter((c) => test(c.code, c.raisonSociale, c.matriculeFiscal, c.telephone, c.email, c.ville)).slice(0, 12);
  const supplierHits = suppliers.filter((s) => test(s.code, s.raisonSociale, s.ville, s.email, s.telephone)).slice(0, 12);
  const articleHits = articles.filter((a) => test(a.reference, a.designation, a.dimension, a.marque, a.codeBarres, a.emplacement)).slice(0, 20);
  const documentHits = documents
    .filter((d) => test(d.numero, d.referenceExterne, d.notes, d.clientName, d.supplierName))
    .slice(0, 20);

  return (
    <>
      <PageHeader eyebrow="Recherche" title={hasQuery ? `Résultats pour « ${sp.q} »` : "Recherche globale"} subtitle="Clients, fournisseurs, produits et documents — recherche transverse sur l'ensemble du référentiel CJA.">
        <form action="/recherche" className="flex items-center gap-2">
          <input name="q" defaultValue={sp.q ?? ""} className="input input-sm w-64" placeholder="Référence, nom, numéro, MF…" autoFocus />
          <button className="btn btn-primary btn-sm">Rechercher</button>
        </form>
      </PageHeader>

      {!hasQuery ? (
        <Card title="Recherche transverse" subtitle="Saisissez au moins 2 caractères">
          <Empty title="Que recherchez-vous ?">
            Exemples : <span className="mono">PRF-COU</span> (référence produit), <span className="mono">El Bahr</span> (client),
            <span className="mono"> FAC-2026</span> (facture), <span className="mono">1122334</span> (matricule fiscal), <span className="mono">Zarzis</span> (ville).
          </Empty>
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          <Card title="Produits & articles" subtitle={`${articleHits.length} résultat(s)`} bodyClassName="">
            {articleHits.length === 0 ? <div className="p-4"><Empty>Aucun produit trouvé.</Empty></div> : (
              <ul className="divide-y divide-line">
                {articleHits.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-[12px]">
                    <div className="min-w-0">
                      <Link href={`/articles/${a.id}`} className="font-semibold hover:text-petrol">{a.designation}</Link>
                      <div className="mono text-[10.5px] text-muted">{a.reference} · {a.famille} · {UNITE_SHORT[a.unite]}{a.marque ? ` · ${a.marque}` : ""}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">{amount(a.prixDemiGros)}</div>
                      <div className="text-[10px] text-muted">demi-gros TND</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Documents" subtitle={`${documentHits.length} résultat(s)`} bodyClassName="">
            {documentHits.length === 0 ? <div className="p-4"><Empty>Aucun document trouvé.</Empty></div> : (
              <ul className="divide-y divide-line">
                {documentHits.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-[12px]">
                    <div className="min-w-0">
                      <Link href={`${["demande_achat", "commande_fournisseur", "reception", "facture_fournisseur"].includes(d.type) ? "/achats" : "/ventes"}/${d.id}`} className="link mono">{d.numero}</Link>
                      <div className="truncate text-[10.5px] text-muted">{DOC_TYPES[d.type]?.label} · {d.clientName ?? d.supplierName ?? "—"} · {fmtDate(d.date)}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">{amount(d.totalTtc)}</div>
                      <Badge tone="slate">{d.statut}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Clients" subtitle={`${clientHits.length} résultat(s)`} bodyClassName="">
            {clientHits.length === 0 ? <div className="p-4"><Empty>Aucun client trouvé.</Empty></div> : (
              <ul className="divide-y divide-line">
                {clientHits.map((c) => (
                  <li key={c.id} className="px-4 py-2.5 text-[12px]">
                    <Link href={`/clients/${c.id}`} className="font-semibold hover:text-petrol">{c.raisonSociale}</Link>
                    <div className="text-[10.5px] text-muted">{c.code} · {c.ville} · {c.telephone ?? "—"} · MF {c.matriculeFiscal ?? "—"}</div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Fournisseurs" subtitle={`${supplierHits.length} résultat(s)`} bodyClassName="">
            {supplierHits.length === 0 ? <div className="p-4"><Empty>Aucun fournisseur trouvé.</Empty></div> : (
              <ul className="divide-y divide-line">
                {supplierHits.map((s) => (
                  <li key={s.id} className="px-4 py-2.5 text-[12px]">
                    <Link href={`/fournisseurs/${s.id}`} className="font-semibold hover:text-petrol">{s.raisonSociale}</Link>
                    <div className="text-[10.5px] text-muted">{s.code} · {s.ville} · {s.delaiLivraison} j · {num(0) === 0 ? s.conditionsAchat ?? "—" : ""}</div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
