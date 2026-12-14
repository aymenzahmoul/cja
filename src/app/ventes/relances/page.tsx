import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { Badge, Card, Empty, PageHeader, Progress, Stat, StatusBadge, Tabs } from "@/components/ui";
import { addPaymentAction } from "@/lib/actions";
import { getReceivables } from "@/lib/data";
import { CATEGORIES_CLIENT, PAYMENT_MODES, amount, fmtDate, money, num, todayISO } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function RelancesPage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string; ok?: string; err?: string }>;
}) {  await requirePermission("ventes");

  const sp = await searchParams;
  const data = await getReceivables();
  const selectedId = sp.client ? Number(sp.client) : data.clients[0]?.clientId;
  const selected = data.clients.find((c) => c.clientId === selectedId) ?? data.clients[0];
  const clientInvoices = data.invoices.filter((i) => i.clientId === selected?.clientId);
  const maxBucket = Math.max(...data.clients.map((c) => c.rest), 1);

  return (
    <>
      <PageHeader
        eyebrow="Ventes · recouvrement"
        title="Relances & impayés"
        subtitle="Balance âgée par client, factures échues, relances imprimables et enregistrement rapide des règlements (espèces, chèque, virement, traite)."
      >
        <Link href="/ventes?type=facture" className="btn btn-outline">Toutes les factures</Link>
        <Link href="/comptabilite?journal=tresorerie" className="btn btn-primary">Journal de trésorerie</Link>
      </PageHeader>

      {sp.ok ? <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">Règlement enregistré et facture mise à jour.</div> : null}
      {sp.err ? <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">Le montant du règlement doit être supérieur à zéro.</div> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Créances totales" value={amount(data.totalRest)} suffix="TND" tone={data.totalRest > 0 ? "amber" : "green"} icon="⌛" hint={`${data.facturesOuvertes} factures ouvertes`} />
        <Stat label="Montant échu" value={amount(data.totalRetard)} suffix="TND" tone={data.totalRetard > 0 ? "red" : "green"} icon="!" hint={`${data.nbEnRetard} factures en retard`} />
        <Stat label="Plus de 60 jours" value={amount(data.totalEchu90)} suffix="TND" tone="red" icon="▲" hint="Risque de recouvrement" />
        <Stat label="Clients à relancer" value={String(data.clients.filter((c) => c.maxRetard > 0).length)} tone="violet" icon="◆" hint={`${data.clients.length} clients avec encours`} />
      </div>

      <div className="mt-4">
        <Tabs
          items={[
            { href: "/ventes", label: "Documents de vente" },
            { href: "/ventes?type=reglements", label: "Encaissements" },
            { href: "/ventes/relances", label: "Relances & impayés", active: true, count: data.facturesOuvertes },
          ].map((t) => ({ ...t, active: t.active ?? t.href === "/ventes/relances" }))}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <Card title="Balance âgée clients" subtitle="Encours par ancienneté d'échéance — sélectionnez un client pour relancer" bodyClassName="">
          <div className="scroll-x">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Client</th><th className="num">Encours</th><th className="num">Non échu</th>
                  <th className="num">1-30 j</th><th className="num">31-60 j</th><th className="num">+ 60 j</th>
                  <th>Poids</th><th></th>
                </tr>
              </thead>
              <tbody>
                {data.clients.map((c) => (
                  <tr key={c.clientId} className={c.clientId === selected?.clientId ? "bg-petrol-soft/50" : ""}>
                    <td>
                      <Link href={`/ventes/relances?client=${c.clientId}`} className="font-semibold hover:text-petrol">{c.name}</Link>
                      <div className="text-[10.5px] text-muted">{CATEGORIES_CLIENT[c.categorie]?.label ?? c.categorie} · {c.nb} facture(s) · {c.conditions} j</div>
                    </td>
                    <td className="num font-semibold">{amount(c.rest)}</td>
                    <td className="num text-muted">{amount(c.b0)}</td>
                    <td className="num text-amber-700">{amount(c.b30)}</td>
                    <td className="num text-orange-700">{amount(c.b60)}</td>
                    <td className={`num font-semibold ${c.b90 > 0 ? "text-red-600" : "text-muted"}`}>{amount(c.b90)}</td>
                    <td className="w-[90px]"><Progress value={c.rest} max={maxBucket} tone={c.b90 > 0 ? "red" : c.b60 > 0 ? "amber" : "teal"} /></td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1">
                        <Link href={`/clients/${c.clientId}`} className="btn btn-ghost btn-sm">Fiche</Link>
                        <Link href={`/print/relance/${c.clientId}`} target="_blank" className="btn btn-outline btn-sm">Relancer</Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-ink font-semibold">
                  <td className="px-3 py-2">Total</td>
                  <td className="num px-3 py-2">{amount(data.totalRest)}</td>
                  <td className="num px-3 py-2">{amount(data.clients.reduce((s, c) => s + c.b0, 0))}</td>
                  <td className="num px-3 py-2">{amount(data.clients.reduce((s, c) => s + c.b30, 0))}</td>
                  <td className="num px-3 py-2">{amount(data.clients.reduce((s, c) => s + c.b60, 0))}</td>
                  <td className="num px-3 py-2 text-red-600">{amount(data.clients.reduce((s, c) => s + c.b90, 0))}</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
          {data.clients.length === 0 ? <div className="p-4"><Empty>Aucun encours client : toutes les factures sont réglées.</Empty></div> : null}
        </Card>

        <Card
          title={selected ? `Dossier ${selected.name}` : "Dossier client"}
          subtitle={selected ? `Encours ${money(selected.rest)} · retard max ${selected.maxRetard} j` : undefined}
          bodyClassName=""
        >
          {selected ? (
            <>
              <div className="grid grid-cols-2 gap-2 border-b border-line px-4 py-3 text-[11.5px]">
                <div><div className="text-muted">Total facturé</div><div className="font-semibold">{money(selected.total)}</div></div>
                <div><div className="text-muted">Encaissé</div><div className="font-semibold text-emerald-700">{money(selected.encaisse)}</div></div>
                <div><div className="text-muted">Avoirs</div><div className="font-semibold">{money(selected.avoirs)}</div></div>
                <div><div className="text-muted">Plafond de crédit</div><div className="font-semibold">{selected.plafond > 0 ? money(selected.plafond) : "—"}</div></div>
                <div className="col-span-2"><div className="text-muted">Contact</div><div className="font-medium">{selected.telephone ?? "—"} · {selected.email ?? "—"}</div></div>
              </div>
              <div className="max-h-[320px] overflow-y-auto">
                {clientInvoices.length === 0 ? <div className="p-4"><Empty>Aucune facture ouverte.</Empty></div> : (
                  <ul className="divide-y divide-line">
                    {clientInvoices.map((inv) => (
                      <li key={inv.id} className="px-4 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <Link href={`/ventes/${inv.id}`} className="link mono text-[12px]">{inv.numero}</Link>
                          <span className="text-[12.5px] font-semibold">{money(inv.rest)}</span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-2 text-[10.5px] text-muted">
                          <span>Échéance {fmtDate(inv.dateEcheance)}</span>
                          {inv.retard > 0 ? <Badge tone="red">{inv.retard} j de retard</Badge> : <Badge tone="green">non échu</Badge>}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <form action={addPaymentAction} className="grid gap-2 border-t border-line p-4">
                <input type="hidden" name="sens" value="encaissement" />
                <input type="hidden" name="clientId" value={selected.clientId} />
                <input type="hidden" name="redirectTo" value={`/ventes/relances?client=${selected.clientId}`} />
                <div className="eyebrow">Encaisser un règlement</div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="field block"><span className="label">Date</span><input type="date" name="date" defaultValue={todayISO()} className="input input-sm" /></label>
                  <label className="field block"><span className="label">Mode</span>
                    <select name="mode" className="input input-sm">
                      {Object.entries(PAYMENT_MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </label>
                  <label className="field block"><span className="label">Montant TND</span>
                    <input type="number" step="0.001" min="0" name="montant" defaultValue={num(clientInvoices[0]?.rest ?? 0).toFixed(3)} className="input input-sm" />
                  </label>
                  <label className="field block"><span className="label">Référence</span><input name="reference" className="input input-sm" placeholder="CHQ / VIR…" /></label>
                </div>
                <label className="field block"><span className="label">Imputation</span>
                  <select name="documentId" className="input input-sm">
                    {clientInvoices.map((i) => <option key={i.id} value={i.id}>{i.numero} — reste {amount(i.rest)} TND</option>)}
                    <option value="">Règlement non imputé (acompte)</option>
                  </select>
                </label>
                <button className="btn btn-primary btn-sm">Enregistrer le règlement</button>
              </form>
            </>
          ) : (
            <div className="p-4"><Empty>Aucun client en encours.</Empty></div>
          )}
        </Card>
      </div>

      <Card className="mt-4" title="Factures échues à relancer" subtitle="Triées par ancienneté — imputation directe d'un règlement" bodyClassName="">
        <div className="scroll-x">
          <table className="tbl">
            <thead>
              <tr><th>Facture</th><th>Client</th><th>Date</th><th>Échéance</th><th className="num">Total TTC</th><th className="num">Réglé</th><th className="num">Reste dû</th><th>Retard</th><th>Statut</th><th></th></tr>
            </thead>
            <tbody>
              {data.invoices.map((inv) => (
                <tr key={inv.id}>
                  <td><Link href={`/ventes/${inv.id}`} className="link mono">{inv.numero}</Link></td>
                  <td className="max-w-[200px] truncate font-medium">{inv.clientName}</td>
                  <td>{fmtDate(inv.date)}</td>
                  <td>{fmtDate(inv.dateEcheance)}</td>
                  <td className="num">{amount(inv.totalTtc)}</td>
                  <td className="num text-muted">{amount(inv.totalPaye)}</td>
                  <td className="num font-semibold">{amount(inv.rest)}</td>
                  <td>{inv.retard > 0 ? <Badge tone={inv.retard > 60 ? "red" : "amber"}>{inv.retard} j</Badge> : <Badge tone="green">à échéance</Badge>}</td>
                  <td><StatusBadge statut={inv.statut} /></td>
                  <td className="text-right">
                    <form action={addPaymentAction} className="flex items-center justify-end gap-1">
                      <input type="hidden" name="sens" value="encaissement" />
                      <input type="hidden" name="clientId" value={inv.clientId ?? ""} />
                      <input type="hidden" name="documentId" value={inv.id} />
                      <input type="hidden" name="date" value={todayISO()} />
                      <input type="hidden" name="mode" value="virement" />
                      <input type="hidden" name="montant" value={inv.rest.toFixed(3)} />
                      <input type="hidden" name="reference" value={`Relance ${inv.numero}`} />
                      <input type="hidden" name="redirectTo" value="/ventes/relances" />
                      <button className="btn btn-outline btn-sm">Solder</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data.invoices.length === 0 ? <div className="p-4"><Empty>Aucune facture impayée. Excellente santé de trésorerie.</Empty></div> : null}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[11px] text-muted">
          <span>{data.invoices.length} factures ouvertes · encours {money(data.totalRest)}</span>
          <span>Le bouton « Solder » enregistre un virement du montant restant et met à jour le statut de la facture.</span>
        </div>
      </Card>
    </>
  );
}
