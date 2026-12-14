import Link from "next/link";
import { Alert, Badge, Card, Empty, PageHeader, Stat, StatusBadge, Tabs } from "@/components/ui";
import { cashMovementAction, closeCashSessionAction, openCashSessionAction } from "@/lib/cash-actions";
import { requirePermission } from "@/lib/auth";
import { canWrite } from "@/lib/rbac";
import { db } from "@/db";
import { cashSessions } from "@/db/schema";
import { getClients, getPayments, getSuppliers } from "@/lib/data";
import { PAYMENT_MODES, amount, fmtDate, money, num, todayISO } from "@/lib/format";
import { desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function CaissePage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const user = await requirePermission("caisse");
  const [payments, sessions, clients, suppliers] = await Promise.all([
    getPayments(),
    db.select().from(cashSessions).orderBy(desc(cashSessions.date), desc(cashSessions.id)).limit(20),
    getClients(),
    getSuppliers(),
  ]);
  const today = todayISO();
  const openSession = sessions.find((s) => s.statut === "ouverte");
  const rowsToday = payments.filter((p) => p.payment.date === today);
  const entrees = rowsToday.filter((p) => p.payment.sens === "encaissement").reduce((s, p) => s + num(p.payment.montant), 0);
  const sorties = rowsToday.filter((p) => p.payment.sens === "decaissement").reduce((s, p) => s + num(p.payment.montant), 0);
  const fond = num(openSession?.fondCaisse ?? 0);
  const solde = fond + entrees - sorties;
  const especes = rowsToday.filter((p) => p.payment.mode === "espece");
  const canEdit = canWrite(user.role, "caisse.write");
  const errors: Record<string, string> = {
    droit: "Votre rôle ne permet pas d'effectuer des opérations de caisse.",
    montant: "Le montant doit être supérieur à zéro.",
    deja: "Une session de caisse est déjà ouverte pour cette date.",
    session: "Session de caisse introuvable.",
  };

  return (
    <>
      <PageHeader eyebrow="Caisse & trésorerie" title="Journal de caisse" subtitle="Ouverture et clôture de caisse, encaissements clients, décaissements fournisseurs et suivi des soldes — montants en TND (3 décimales).">
        <Link href="/comptabilite?journal=tresorerie" className="btn btn-outline">Journal comptable</Link>
        <a href="/api/v1/cash/journal?format=csv" className="btn btn-primary">Exporter la caisse</a>
      </PageHeader>

      {sp.ok ? <div className="mb-3"><Alert tone="green">Opération de caisse enregistrée.</Alert></div> : null}
      {sp.err ? <div className="mb-3"><Alert tone="red">{errors[sp.err] ?? "Opération impossible."}</Alert></div> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Fond de caisse" value={amount(fond)} suffix="TND" tone="slate" icon="◫" hint={openSession ? `Ouverte le ${fmtDate(openSession.date)}` : "Aucune session ouverte"} />
        <Stat label="Encaissements du jour" value={amount(entrees)} suffix="TND" tone="green" icon="↓" hint={`${rowsToday.filter((p) => p.payment.sens === "encaissement").length} opérations`} />
        <Stat label="Décaissements du jour" value={amount(sorties)} suffix="TND" tone="red" icon="↑" hint={`${rowsToday.filter((p) => p.payment.sens === "decaissement").length} opérations`} />
        <Stat label="Solde théorique" value={amount(solde)} suffix="TND" tone={solde >= 0 ? "teal" : "red"} icon="=" hint="Fond + entrées − sorties" />
        <Stat label="Espèces en caisse" value={amount(especes.reduce((s, p) => s + num(p.payment.montant), 0))} suffix="TND" tone="violet" icon="₮" hint={`${especes.length} règlement(s) espèces`} />
      </div>

      <div className="mt-4">
        <Tabs items={[{ href: "/caisse", label: "Caisse du jour", active: true, count: rowsToday.length }, { href: "/comptabilite?journal=tresorerie", label: "Toutes les transactions", active: false }, { href: "/ventes?type=reglements", label: "Encaissements clients", active: false }]} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="Session de caisse" subtitle="Ouverture, suivi et clôture" className="xl:col-span-1">
          {openSession ? (
            <>
              <div className="rounded-lg border border-petrol/25 bg-petrol-soft px-3 py-2 text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Session ouverte</span>
                  <StatusBadge statut="en_cours" label="Ouverte" />
                </div>
                <div className="mt-1 text-[11px] text-muted">Date {fmtDate(openSession.date)} · fond {money(openSession.fondCaisse)}</div>
                <div className="text-[11px] text-muted">Caissier : {user.nom}</div>
              </div>
              <div className="mt-3 space-y-1 text-[12px]">
                <div className="flex justify-between"><span className="text-muted">Fond de caisse</span><span className="font-semibold">{amount(fond)}</span></div>
                <div className="flex justify-between"><span className="text-muted">+ Encaissements</span><span className="font-semibold text-emerald-700">{amount(entrees)}</span></div>
                <div className="flex justify-between"><span className="text-muted">− Décaissements</span><span className="font-semibold text-red-600">{amount(sorties)}</span></div>
                <div className="flex justify-between border-t border-line pt-1 text-[13px]"><span className="font-semibold">Solde compté</span><span className="font-bold">{amount(solde)} TND</span></div>
              </div>
              {canEdit ? (
                <form action={closeCashSessionAction} className="mt-3">
                  <input type="hidden" name="id" value={openSession.id} />
                  <button className="btn btn-primary w-full">Clôturer la caisse du jour</button>
                </form>
              ) : <Alert tone="amber">Rôle en lecture seule (caisse).</Alert>}
            </>
          ) : (
            canEdit ? (
              <form action={openCashSessionAction} className="grid gap-2">
                <label className="field block"><span className="label">Date</span><input type="date" name="date" defaultValue={today} className="input input-sm" /></label>
                <label className="field block"><span className="label">Fond de caisse (TND)</span><input name="fondCaisse" type="number" step="0.001" min="0" defaultValue="0.000" className="input input-sm" /></label>
                <label className="field block"><span className="label">Notes</span><input name="notes" className="input input-sm" placeholder="Ouverture matinale, caisse atelier…" /></label>
                <button className="btn btn-primary btn-sm">Ouvrir la caisse</button>
              </form>
            ) : <Alert tone="amber">Aucune session ouverte. Votre rôle ne permet pas l&apos;ouverture.</Alert>
          )}
        </Card>

        <Card title="Nouvelle opération de caisse" subtitle="Encaissement client ou décaissement fournisseur" className="xl:col-span-1">
          {canEdit ? (
            <form action={cashMovementAction} className="grid gap-2">
              <div className="grid grid-cols-2 gap-2">
                <label className="field block"><span className="label">Sens</span>
                  <select name="sens" className="input input-sm">
                    <option value="encaissement">Encaissement client</option>
                    <option value="decaissement">Décaissement fournisseur</option>
                  </select>
                </label>
                <label className="field block"><span className="label">Mode</span>
                  <select name="mode" className="input input-sm">
                    {Object.entries(PAYMENT_MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </label>
              </div>
              <label className="field block"><span className="label">Montant (TND)</span><input name="montant" type="number" step="0.001" min="0" className="input input-sm" placeholder="0.000" required /></label>
              <div className="grid grid-cols-2 gap-2">
                <label className="field block"><span className="label">Client</span>
                  <select name="clientId" className="input input-sm"><option value="">—</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.raisonSociale}</option>)}</select>
                </label>
                <label className="field block"><span className="label">Fournisseur</span>
                  <select name="supplierId" className="input input-sm"><option value="">—</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.raisonSociale}</option>)}</select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="field block"><span className="label">Date</span><input type="date" name="date" defaultValue={today} className="input input-sm" /></label>
                <label className="field block"><span className="label">Référence</span><input name="reference" className="input input-sm" placeholder="CHQ, VIR…" /></label>
              </div>
              <button className="btn btn-primary btn-sm">Enregistrer l&apos;opération</button>
            </form>
          ) : <Alert tone="amber">Rôle en lecture seule : les écritures de caisse sont réservées au caissier, au comptable et à l&apos;administrateur.</Alert>}
        </Card>

        <Card title="Historique des sessions" subtitle="20 dernières journées de caisse" bodyClassName="" className="xl:col-span-1">
          {sessions.length === 0 ? <div className="p-4"><Empty>Aucune session de caisse enregistrée.</Empty></div> : (
            <ul className="max-h-[320px] divide-y divide-line overflow-y-auto">
              {sessions.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-[11.5px]">
                  <div>
                    <div className="font-semibold">{fmtDate(s.date)}</div>
                    <div className="text-[10.5px] text-muted">Fond {amount(s.fondCaisse)} · E {amount(s.totalEntrees)} · S {amount(s.totalSorties)}</div>
                  </div>
                  <div className="text-right">
                    <Badge tone={s.statut === "ouverte" ? "amber" : "green"}>{s.statut === "ouverte" ? "Ouverte" : "Clôturée"}</Badge>
                    <div className="mt-0.5 font-semibold">{amount(num(s.fondCaisse) + num(s.totalEntrees) - num(s.totalSorties))}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-4" title="Journal de caisse du jour" subtitle={`${fmtDate(today)} — ${rowsToday.length} opération(s)`} bodyClassName="">
        <div className="scroll-x">
          <table className="tbl">
            <thead><tr><th>Date</th><th>Sens</th><th>Tiers</th><th>Mode</th><th>Référence</th><th>Document</th><th className="num">Montant TND</th><th>Statut</th></tr></thead>
            <tbody>
              {rowsToday.map((p) => (
                <tr key={p.payment.id}>
                  <td>{fmtDate(p.payment.date)}</td>
                  <td><Badge tone={p.payment.sens === "encaissement" ? "green" : "red"}>{p.payment.sens === "encaissement" ? "Encaissement" : "Décaissement"}</Badge></td>
                  <td className="font-medium">{p.clientName ?? p.supplierName ?? "—"}</td>
                  <td className="text-muted">{PAYMENT_MODES[p.payment.mode] ?? p.payment.mode}</td>
                  <td className="mono text-[11px]">{p.payment.reference ?? "—"}</td>
                  <td>{p.docNumero ? <Link href={`/${p.payment.sens === "encaissement" ? "ventes" : "achats"}/${p.payment.documentId}`} className="link mono">{p.docNumero}</Link> : "—"}</td>
                  <td className="num font-semibold">{amount(p.payment.montant)}</td>
                  <td><StatusBadge statut={p.payment.statut} /></td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-ink font-semibold">
                <td colSpan={6} className="text-right">Total encaissé / décaissé</td>
                <td className="num">{amount(entrees)} / {amount(sorties)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
        {rowsToday.length === 0 ? <div className="p-4"><Empty>Aucune opération aujourd&apos;hui. Enregistrez un encaissement ou ouvrez une caisse.</Empty></div> : null}
      </Card>
    </>
  );
}
