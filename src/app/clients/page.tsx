import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { Badge, Card, Empty, Money, PageHeader, Progress, Stat, Tabs } from "@/components/ui";
import { ClientForm } from "@/components/forms";
import { getClientStats, getClients } from "@/lib/data";
import { CATEGORIES_CLIENT, NIVEAUX, amount, fmtDate, num, qty } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ categorie?: string; q?: string; ok?: string }>;
}) {  await requirePermission("clients");

  const sp = await searchParams;
  const [list, stats] = await Promise.all([getClients(), getClientStats()]);
  const categorie = sp.categorie ?? "tous";
  const q = (sp.q ?? "").toLowerCase();
  const filtered = list.filter((c) => {
    const matchCat = categorie === "tous" || c.categorie === categorie;
    const matchQ = !q || [c.raisonSociale, c.code, c.matriculeFiscal, c.ville, c.telephone].join(" ").toLowerCase().includes(q);
    return matchCat && matchQ;
  });
  const totalCA = [...stats.values()].reduce((s, v) => s + v.caTtc, 0);
  const totalSolde = [...stats.values()].reduce((s, v) => s + Math.max(0, v.solde), 0);
  const plafonds = list.reduce((s, c) => s + num(c.plafondCredit), 0);

  return (
    <>
      <PageHeader eyebrow="Référentiel" title="Clients & professionnels" subtitle="Menuiseries, entreprises de bâtiment, revendeurs et particuliers — tarifs, encours et historique d'achats.">
        <span className="rounded-lg border border-line bg-white px-3 py-2 text-[11.5px] text-muted">{list.length} fiches clients</span>
      </PageHeader>

      {sp.ok ? <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">Fiche client enregistrée.</div> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Chiffre d'affaires TTC" value={amount(totalCA)} suffix="TND" tone="teal" icon="↑" />
        <Stat label="Encours clients" value={amount(totalSolde)} suffix="TND" tone={totalSolde > 0 ? "amber" : "green"} icon="⌛" />
        <Stat label="Plafonds de crédit accordés" value={amount(plafonds)} suffix="TND" tone="blue" icon="▦" />
        <Stat label="Revendeurs / pros" value={String(list.filter((c) => c.categorie !== "particulier").length)} hint={`${list.filter((c) => c.categorie === "particulier").length} particuliers`} tone="violet" icon="◆" />
      </div>

      <div className="mt-4">
        <Tabs
          items={[
            { href: "/clients", label: "Tous", active: categorie === "tous", count: list.length },
            ...Object.entries(CATEGORIES_CLIENT).map(([k, v]) => ({
              href: `/clients?categorie=${k}`,
              label: v.label,
              active: categorie === k,
              count: list.filter((c) => c.categorie === k).length,
            })),
          ]}
        />
      </div>

      <Card
        title="Portefeuille clients"
        subtitle="Solde = factures TTC − avoirs − encaissements enregistrés"
        action={
          <form className="flex items-center gap-2" action="/clients">
            {categorie !== "tous" ? <input type="hidden" name="categorie" value={categorie} /> : null}
            <input name="q" defaultValue={sp.q ?? ""} className="input input-sm w-48" placeholder="Rechercher…" />
            <button className="btn btn-outline btn-sm">Rechercher</button>
          </form>
        }
        bodyClassName=""
      >
        <div className="scroll-x">
          <table className="tbl">
            <thead>
              <tr>
                <th>Code</th>
                <th>Raison sociale</th>
                <th>Catégorie</th>
                <th>Tarif</th>
                <th>Contact</th>
                <th className="num">CA TTC</th>
                <th className="num">Solde</th>
                <th>Encours / plafond</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const st = stats.get(c.id);
                const solde = st?.solde ?? 0;
                const plafond = num(c.plafondCredit);
                return (
                  <tr key={c.id}>
                    <td className="mono text-[11.5px] text-muted">{c.code}</td>
                    <td>
                      <Link href={`/clients/${c.id}`} className="font-semibold hover:text-petrol">{c.raisonSociale}</Link>
                      <div className="text-[11px] text-muted">{c.ville} · {c.matriculeFiscal ?? "sans MF"}</div>
                    </td>
                    <td><Badge tone={c.categorie === "revendeur" ? "violet" : c.categorie === "particulier" ? "slate" : "teal"}>{CATEGORIES_CLIENT[c.categorie]?.label ?? c.categorie}</Badge></td>
                    <td className="text-[11.5px] text-muted">{NIVEAUX[c.niveauPrix] ?? c.niveauPrix}</td>
                    <td className="text-[11.5px]">{c.telephone}<div className="text-muted">{c.contactNom ?? "—"}</div></td>
                    <td className="num">{amount(st?.caTtc ?? 0)}</td>
                    <td className={`num font-semibold ${solde > 0 ? "text-amber-700" : "text-emerald-700"}`}>{amount(solde)}</td>
                    <td className="min-w-[120px]">
                      <Progress value={Math.max(0, solde)} max={plafond || Math.max(1, solde)} tone={plafond > 0 && solde > plafond ? "red" : solde > 0 ? "amber" : "green"} />
                      <div className="mt-1 text-[10.5px] text-muted">{plafond > 0 ? `plafond ${amount(plafond)}` : "aucun plafond"}</div>
                    </td>
                    <td className="text-right">
                      <Link href={`/clients/${c.id}`} className="btn btn-outline btn-sm">Ouvrir</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 ? <div className="p-4"><Empty>Aucun client ne correspond à cette recherche.</Empty></div> : null}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[11px] text-muted">
          <span>{filtered.length} client(s) affiché(s) · {qty([...stats.values()].reduce((s, v) => s + v.nbFactures, 0))} factures</span>
          <span>Dernière activité : {fmtDate(list[0]?.createdAt ? String(list[0].createdAt) : null)}</span>
        </div>
      </Card>

      <details className="card mt-4">
        <summary className="card-head cursor-pointer list-none">
          <div>
            <h2 className="card-title">Nouveau client</h2>
            <p className="mt-0.5 text-[12px] text-muted">Créer une fiche client avec ses conditions commerciales.</p>
          </div>
          <span className="btn btn-primary btn-sm">+ Ajouter</span>
        </summary>
        <div className="card-body border-t border-line">
          <ClientForm />
        </div>
      </details>
    </>
  );
}
