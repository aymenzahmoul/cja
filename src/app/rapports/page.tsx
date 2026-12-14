import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { Card, Empty, PageHeader, Progress, Stat } from "@/components/ui";
import { getAnalytics } from "@/lib/data";
import { FAMILLES, PAYMENT_MODES, amount, int, money, num, qty } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {  await requirePermission("rapports");

  const a = await getAnalytics();
  const maxMonth = Math.max(...a.monthly.map((m) => Math.max(m.ventes, m.achats)), 1);
  const caFamille = Math.max(...a.familles.map((f) => f.caHt), 1);
  const topCa = Math.max(...a.topArticles.map((x) => x.caHt), 1);
  const clientsCa = Math.max(...a.topClients.map((c) => c.caHt), 1);
  const stockTotal = a.stockByFamille.reduce((s, f) => s + f.valeur, 0);
  const modesTotal = a.modes.reduce((s, m) => s + m.montant, 0);

  return (
    <>
      <PageHeader
        eyebrow="Pilotage & analyses"
        title="Rapports d'activité"
        subtitle="Ventes, achats, marges par famille, performance des articles et des clients, valeur du stock et moyens de règlement."
      >
        <Link href="/comptabilite" className="btn btn-outline">Journaux comptables</Link>
        <Link href="/" className="btn btn-primary">Tableau de bord</Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <Stat label="Ventes HT" value={amount(a.ventesHt)} suffix="TND" tone="teal" icon="↑" hint={`Avoirs ${amount(a.avoirsHt)} TND`} />
        <Stat label="Achats HT" value={amount(a.achatsHt)} suffix="TND" tone="violet" icon="↓" />
        <Stat label="Marge brute" value={amount(a.margeBrute)} suffix="TND" tone={a.margeBrute > 0 ? "green" : "red"} icon="%" hint={`Taux ${a.tauxMarge.toFixed(1)} %`} />
        <Stat label="Valeur du stock" value={amount(a.valeurStock)} suffix="TND" tone="blue" icon="▦" hint="Valorisé au prix d'achat" />
        <Stat label="Conversion devis" value={a.tauxConversion.toFixed(0)} suffix="%" tone="amber" icon="⇄" hint={`${a.devisGagnes}/${a.devisTotal} devis validés`} />
        <Stat label="Devis émis" value={amount(a.devisMontant)} suffix="TND" tone="slate" icon="▤" />
      </div>

      <Card
        className="mt-4"
        title="Ventes, achats et trésorerie"
        subtitle="12 derniers mois — montants HT/TTC en dinars tunisiens"
        action={
          <div className="flex items-center gap-3 text-[11px] text-muted">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-petrol" /> Ventes HT</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-red-400" /> Achats HT</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-accent" /> Encaissé</span>
          </div>
        }
      >
        <div className="flex h-[190px] items-end gap-1.5 border-b border-line pb-1">
          {a.monthly.map((m) => (
            <div key={m.key} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex h-[158px] w-full items-end justify-center gap-0.5">
                <div className="w-1/3 min-w-[6px] rounded-t bg-petrol/85" style={{ height: `${Math.max(2, (m.ventes / maxMonth) * 100)}%` }} title={`Ventes ${money(m.ventes)}`} />
                <div className="w-1/3 min-w-[6px] rounded-t bg-red-400/80" style={{ height: `${Math.max(2, (m.achats / maxMonth) * 100)}%` }} title={`Achats ${money(m.achats)}`} />
                <div className="w-1/3 min-w-[6px] rounded-t bg-accent/80" style={{ height: `${Math.max(2, (m.encaisse / maxMonth) * 100)}%` }} title={`Encaissé ${money(m.encaisse)}`} />
              </div>
              <span className="text-[9.5px] font-medium capitalize text-muted">{m.label}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <div className="rounded-lg border border-line px-3 py-2">
            <div className="text-[10.5px] uppercase tracking-wide text-muted">Cumul ventes HT</div>
            <div className="text-[14px] font-semibold">{money(a.monthly.reduce((s, m) => s + m.ventes, 0))}</div>
          </div>
          <div className="rounded-lg border border-line px-3 py-2">
            <div className="text-[10.5px] uppercase tracking-wide text-muted">Cumul achats HT</div>
            <div className="text-[14px] font-semibold">{money(a.monthly.reduce((s, m) => s + m.achats, 0))}</div>
          </div>
          <div className="rounded-lg border border-line px-3 py-2">
            <div className="text-[10.5px] uppercase tracking-wide text-muted">Cumul encaissements</div>
            <div className="text-[14px] font-semibold text-emerald-700">{money(a.monthly.reduce((s, m) => s + m.encaisse, 0))}</div>
          </div>
        </div>
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="Chiffre d'affaires par famille" subtitle="CA HT facturé, coût d'achat et marge" bodyClassName="">
          <div className="scroll-x">
            <table className="tbl">
              <thead><tr><th>Famille</th><th className="num">Lignes</th><th className="num">Qté</th><th className="num">CA HT</th><th className="num">Coût</th><th className="num">Marge</th><th>Taux</th></tr></thead>
              <tbody>
                {a.familles.map((f) => (
                  <tr key={f.famille}>
                    <td>
                      <div className="font-semibold">{FAMILLES[f.famille] ?? f.famille}</div>
                      <div className="mt-1 w-[130px]"><Progress value={f.caHt} max={caFamille} /></div>
                    </td>
                    <td className="num text-muted">{int(f.lignes)}</td>
                    <td className="num">{qty(f.quantite)}</td>
                    <td className="num font-semibold">{amount(f.caHt)}</td>
                    <td className="num text-muted">{amount(f.cout)}</td>
                    <td className={`num font-semibold ${f.marge > 0 ? "text-emerald-700" : "text-red-600"}`}>{amount(f.marge)}</td>
                    <td className={`num ${f.tauxMarge < 15 ? "text-amber-700" : "text-emerald-700"}`}>{f.tauxMarge.toFixed(1)} %</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-ink font-semibold">
                  <td className="px-3 py-2">Total</td>
                  <td className="num px-3 py-2">{int(a.familles.reduce((s, f) => s + f.lignes, 0))}</td>
                  <td />
                  <td className="num px-3 py-2">{amount(a.familles.reduce((s, f) => s + f.caHt, 0))}</td>
                  <td className="num px-3 py-2">{amount(a.familles.reduce((s, f) => s + f.cout, 0))}</td>
                  <td className="num px-3 py-2">{amount(a.familles.reduce((s, f) => s + f.marge, 0))}</td>
                  <td className="num px-3 py-2">{a.tauxMarge.toFixed(1)} %</td>
                </tr>
              </tfoot>
            </table>
          </div>
          {a.familles.length === 0 ? <div className="p-4"><Empty>Aucune vente facturée.</Empty></div> : null}
        </Card>

        <Card title="Meilleurs articles" subtitle="Classement par chiffre d'affaires HT" bodyClassName="">
          <div className="scroll-x">
            <table className="tbl">
              <thead><tr><th>Article</th><th className="num">Qté vendue</th><th className="num">CA HT</th><th className="num">Marge</th><th className="num">Taux</th></tr></thead>
              <tbody>
                {a.topArticles.map((x) => (
                  <tr key={x.id}>
                    <td>
                      <Link href={`/articles/${x.id}`} className="font-semibold hover:text-petrol">{x.reference}</Link>
                      <div className="max-w-[240px] truncate text-[10.5px] text-muted">{x.designation}</div>
                      <div className="mt-1 w-[130px]"><Progress value={x.caHt} max={topCa} tone="violet" /></div>
                    </td>
                    <td className="num">{qty(x.quantite)}</td>
                    <td className="num font-semibold">{amount(x.caHt)}</td>
                    <td className="num">{amount(x.marge)}</td>
                    <td className={`num ${x.tauxMarge < 15 ? "text-amber-700" : "text-emerald-700"}`}>{x.tauxMarge.toFixed(1)} %</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {a.topArticles.length === 0 ? <div className="p-4"><Empty>Pas encore de ventes.</Empty></div> : null}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title="Top clients" subtitle="CA HT facturé" bodyClassName="">
          <ul className="divide-y divide-line">
            {a.topClients.map((c, idx) => (
              <li key={c.id} className="px-4 py-2.5">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <Link href={`/clients/${c.id}`} className="truncate font-medium hover:text-petrol">
                    <span className="mr-1.5 inline-flex h-4 w-4 items-center justify-center rounded bg-canvas text-[9px] text-muted">{idx + 1}</span>
                    {c.name}
                  </Link>
                  <span className="whitespace-nowrap font-semibold">{amount(c.caHt)}</span>
                </div>
                <div className="mt-1.5"><Progress value={c.caHt} max={clientsCa} /></div>
                <div className="mt-1 text-[10.5px] text-muted">{c.count} facture(s)</div>
              </li>
            ))}
            {a.topClients.length === 0 ? <li className="p-4"><Empty>Aucun client facturé.</Empty></li> : null}
          </ul>
        </Card>

        <Card title="Achats par fournisseur" subtitle="Factures fournisseurs TTC" bodyClassName="">
          <table className="tbl">
            <thead><tr><th>Fournisseur</th><th className="num">Factures</th><th className="num">Total TTC</th><th className="num">Part</th></tr></thead>
            <tbody>
              {a.topSuppliers.map((s) => {
                const total = a.topSuppliers.reduce((x, y) => x + y.total, 0);
                return (
                  <tr key={s.id}>
                    <td><Link href={`/fournisseurs/${s.id}`} className="font-medium hover:text-petrol">{s.name}</Link></td>
                    <td className="num text-muted">{s.count}</td>
                    <td className="num font-semibold">{amount(s.total)}</td>
                    <td className="num text-muted">{total > 0 ? ((s.total / total) * 100).toFixed(1) : "0.0"} %</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {a.topSuppliers.length === 0 ? <div className="p-4"><Empty>Aucun achat.</Empty></div> : null}
        </Card>

        <div className="space-y-4">
          <Card title="Moyens de règlement" subtitle="Encaissements et décaissements cumulés">
            <ul className="space-y-2">
              {a.modes.map((m) => (
                <li key={m.mode}>
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-muted">{PAYMENT_MODES[m.mode] ?? m.mode}</span>
                    <span className="font-semibold">{money(m.montant)}</span>
                  </div>
                  <div className="mt-1"><Progress value={m.montant} max={modesTotal || 1} tone="teal" /></div>
                </li>
              ))}
              {a.modes.length === 0 ? <Empty>Aucun règlement.</Empty> : null}
            </ul>
          </Card>

          <Card title="Valeur du stock par famille" subtitle="Au prix d'achat">
            <ul className="space-y-2">
              {a.stockByFamille.map((f) => (
                <li key={f.famille}>
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-muted">{FAMILLES[f.famille] ?? f.famille}</span>
                    <span className="font-semibold">{amount(f.valeur)}</span>
                  </div>
                  <div className="mt-1"><Progress value={f.valeur} max={stockTotal || 1} tone="blue" /></div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Lecture des résultats" subtitle="Points d'attention issus des données">
          <ul className="space-y-1.5 text-[12px] text-muted">
            <li>• Marge brute globale : <b className="text-ink">{money(a.margeBrute)}</b> ({a.tauxMarge.toFixed(1)} % du CA net).</li>
            <li>• Famille la plus rentable : <b className="text-ink">{FAMILLES[a.familles[0]?.famille ?? ""] ?? "—"}</b> avec {a.familles[0]?.tauxMarge.toFixed(1) ?? "0"} % de marge.</li>
            <li>• Article phare : <b className="text-ink">{a.topArticles[0]?.reference ?? "—"}</b> ({money(a.topArticles[0]?.caHt ?? 0)} de CA).</li>
            <li>• Taux de conversion des devis : <b className="text-ink">{a.tauxConversion.toFixed(0)} %</b> — relancer les devis en statut « envoyé ».</li>
            <li>• Stock immobilisé : <b className="text-ink">{money(a.valeurStock)}</b> au prix d&apos;achat.</li>
          </ul>
        </Card>
        <Card title="Exports" subtitle="Données disponibles dans les autres modules">
          <div className="flex flex-wrap gap-2">
            <Link href="/articles" className="btn btn-outline btn-sm">Catalogue & tarifs</Link>
            <Link href="/stock" className="btn btn-outline btn-sm">État du stock</Link>
            <Link href="/ventes/relances" className="btn btn-outline btn-sm">Relances clients</Link>
            <a href="/api/export/journal?kind=ventes&format=csv" className="btn btn-outline btn-sm">Journal ventes CSV</a>
            <a href="/api/export/journal?kind=achats&format=logiciel" className="btn btn-outline btn-sm">Achats format logiciel</a>
            <a href="/api/export/journal?kind=tresorerie&format=csv" className="btn btn-outline btn-sm">Trésorerie CSV</a>
          </div>
          <div className="mt-3 text-[11px] leading-snug text-muted">
            Les analyses sont recalculées en temps réel à partir des documents validés (factures et avoirs). Les montants sont exprimés
            en dinars tunisiens avec trois décimales (millimes), TVA à 19 %.
          </div>
        </Card>
      </div>
    </>
  );
}
