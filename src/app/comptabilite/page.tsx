import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { Badge, Card, Empty, PageHeader, Stat, StatusBadge, Tabs } from "@/components/ui";
import { getAccountingJournal, getDocuments, getPayments } from "@/lib/data";
import { markPaymentAction } from "@/lib/actions";
import { DOC_TYPES, PAYMENT_MODES, amount, fmtDate, money, num } from "@/lib/format";

export const dynamic = "force-dynamic";

const KINDS = [
  { key: "ventes", label: "Journal des ventes" },
  { key: "achats", label: "Journal des achats" },
  { key: "tresorerie", label: "Encaissements / décaissements" },
] as const;

export default async function AccountingPage({ searchParams }: { searchParams: Promise<{ journal?: string; ok?: string }> }) {  await requirePermission("comptabilite");

  const sp = await searchParams;
  const kind = (["ventes", "achats", "tresorerie"] as const).includes((sp.journal ?? "") as "ventes") ? (sp.journal as "ventes" | "achats" | "tresorerie") : "ventes";
  const [journal, docs, pays] = await Promise.all([getAccountingJournal(kind), getDocuments(), getPayments()]);
  const debit = journal.rows.reduce((s, r) => s + r.debit, 0);
  const credit = journal.rows.reduce((s, r) => s + r.credit, 0);
  const factures = docs.filter((d) => d.type === "facture");
  const facturesFourn = docs.filter((d) => d.type === "facture_fournisseur");
  const tvaCollectee = factures.reduce((s, d) => s + num(d.totalTva), 0) - docs.filter((d) => d.type === "avoir").reduce((s, d) => s + num(d.totalTva), 0);
  const tvaDeductible = facturesFourn.reduce((s, d) => s + num(d.totalTva), 0);
  const timbres = factures.reduce((s, d) => s + num(d.timbre), 0);
  const traites = pays.filter((p) => p.payment.statut === "a_encaisser");

  return (
    <>
      <PageHeader
        eyebrow="Comptabilité simplifiée"
        title="Journaux & export"
        subtitle="Journaux des ventes, des achats et de trésorerie — export des écritures au format CSV ou compatible logiciel de comptabilité (journal, compte, débit, crédit)."
      >
        <a href={`/api/export/journal?kind=${kind}&format=csv`} className="btn btn-outline">Export CSV</a>
        <a href={`/api/export/journal?kind=${kind}&format=logiciel`} className="btn btn-primary">Export logiciel comptable</a>
      </PageHeader>

      {sp.ok ? <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">Règlement mis à jour.</div> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="TVA collectée" value={amount(tvaCollectee)} suffix="TND" tone="teal" icon="%" hint="Factures − avoirs" />
        <Stat label="TVA déductible" value={amount(tvaDeductible)} suffix="TND" tone="blue" icon="↓" hint="Factures fournisseurs" />
        <Stat label="TVA nette due" value={amount(Math.max(0, tvaCollectee - tvaDeductible))} suffix="TND" tone={tvaCollectee - tvaDeductible > 0 ? "amber" : "green"} icon="⇄" hint="À déclarer (mensuelle)" />
        <Stat label="Timbres fiscaux" value={amount(timbres)} suffix="TND" tone="violet" icon="₮" hint="Factures de vente" />
      </div>

      <div className="mt-4">
        <Tabs items={KINDS.map((k) => ({ href: `/comptabilite?journal=${k.key}`, label: k.label, active: kind === k.key, count: k.key === kind ? journal.rows.length : undefined }))} />
      </div>

      <Card
        title={journal.title}
        subtitle={`${journal.rows.length} écriture(s) — exercice ${new Date().getFullYear()}`}
        action={
          <div className="flex items-center gap-2">
            <a href={`/api/export/journal?kind=${kind}&format=csv`} className="btn btn-outline btn-sm">CSV</a>
            <a href={`/api/export/journal?kind=${kind}&format=logiciel`} className="btn btn-dark btn-sm">Format logiciel</a>
          </div>
        }
        bodyClassName=""
      >
        <div className="scroll-x">
          <table className="tbl">
            <thead>
              <tr>{journal.columns.map((c) => <th key={c} className={c === "Débit" || c === "Crédit" ? "num" : ""}>{c}</th>)}</tr>
            </thead>
            <tbody>
              {journal.rows.map((r, idx) => (
                <tr key={idx}>
                  <td className="whitespace-nowrap">{fmtDate(r.date)}</td>
                  <td className="mono text-[11px]">{r.piece}</td>
                  <td className="max-w-[360px] truncate">{r.libelle}</td>
                  <td className="mono text-[11px] text-muted">{r.compte}</td>
                  <td className="num">{r.debit ? amount(r.debit) : "—"}</td>
                  <td className="num">{r.credit ? amount(r.credit) : "—"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-ink font-semibold">
                <td colSpan={4} className="px-3 py-2 text-right">Totaux</td>
                <td className="num px-3 py-2">{amount(debit)}</td>
                <td className="num px-3 py-2">{amount(credit)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        {journal.rows.length === 0 ? <div className="p-4"><Empty>Aucune écriture pour ce journal.</Empty></div> : null}
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Suivi des traites et chèques à encaisser" subtitle="Relances et encaissements en attente" bodyClassName="">
          {traites.length === 0 ? (
            <div className="p-4"><Empty>Aucun effet en attente.</Empty></div>
          ) : (
            <table className="tbl">
              <thead><tr><th>Date</th><th>Client</th><th>Mode</th><th>Référence</th><th>Échéance</th><th className="num">Montant</th><th></th></tr></thead>
              <tbody>
                {traites.map((p) => (
                  <tr key={p.payment.id}>
                    <td>{fmtDate(p.payment.date)}</td>
                    <td className="font-medium">{p.clientName ?? p.supplierName ?? "—"}</td>
                    <td>{PAYMENT_MODES[p.payment.mode] ?? p.payment.mode}</td>
                    <td className="mono text-[11px]">{p.payment.reference ?? "—"}</td>
                    <td>{fmtDate(p.payment.echeance)}</td>
                    <td className="num font-semibold">{amount(p.payment.montant)}</td>
                    <td className="text-right">
                      <form action={markPaymentAction}>
                        <input type="hidden" name="id" value={p.payment.id} />
                        <input type="hidden" name="statut" value="encaisse" />
                        <input type="hidden" name="redirectTo" value={`/comptabilite?journal=${kind}&ok=reglement`} />
                        <button className="btn btn-outline btn-sm">Marquer encaissé</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card title="Contrôle de cohérence" subtitle="Rapprochements rapides">
          <ul className="space-y-2 text-[12px]">
            <li className="flex justify-between gap-2"><span className="text-muted">Factures de vente</span><span className="font-semibold">{factures.length}</span></li>
            <li className="flex justify-between gap-2"><span className="text-muted">Factures fournisseurs</span><span className="font-semibold">{facturesFourn.length}</span></li>
            <li className="flex justify-between gap-2"><span className="text-muted">Encaissements</span><span className="font-semibold">{money(pays.filter((p) => p.payment.sens === "encaissement").reduce((s, p) => s + num(p.payment.montant), 0))}</span></li>
            <li className="flex justify-between gap-2"><span className="text-muted">Décaissements</span><span className="font-semibold">{money(pays.filter((p) => p.payment.sens === "decaissement").reduce((s, p) => s + num(p.payment.montant), 0))}</span></li>
            <li className="flex justify-between gap-2"><span className="text-muted">Solde de trésorerie</span><span className="font-semibold text-petrol">{money(pays.filter((p) => p.payment.sens === "encaissement").reduce((s, p) => s + num(p.payment.montant), 0) - pays.filter((p) => p.payment.sens === "decaissement").reduce((s, p) => s + num(p.payment.montant), 0))}</span></li>
          </ul>
          <div className="mt-3 border-t border-line pt-3 text-[11px] text-muted">
            L&apos;export « logiciel » génère un fichier texte à largeur fixe (journal ; date ; compte ; libellé ; débit ; crédit) importable dans la plupart des logiciels comptables tunisiens. Vérifiez le plan comptable avec votre cabinet.
          </div>
        </Card>
      </div>

      <Card className="mt-4" title="Derniers règlements" subtitle="Tous modes confondus" bodyClassName="">
        <div className="scroll-x">
          <table className="tbl">
            <thead><tr><th>Date</th><th>Sens</th><th>Tiers</th><th>Mode</th><th>Référence</th><th>Document</th><th className="num">Montant</th><th>Statut</th></tr></thead>
            <tbody>
              {pays.slice(0, 12).map((p) => (
                <tr key={p.payment.id}>
                  <td>{fmtDate(p.payment.date)}</td>
                  <td><Badge tone={p.payment.sens === "encaissement" ? "green" : "red"}>{p.payment.sens === "encaissement" ? "Encaissement" : "Décaissement"}</Badge></td>
                  <td className="font-medium">{p.clientName ?? p.supplierName ?? "—"}</td>
                  <td>{PAYMENT_MODES[p.payment.mode] ?? p.payment.mode}</td>
                  <td className="mono text-[11px]">{p.payment.reference ?? "—"}</td>
                  <td>{p.docNumero ? <Link href={`/${p.payment.sens === "encaissement" ? "ventes" : "achats"}/${p.payment.documentId}`} className="link mono">{p.docNumero}</Link> : <span className="text-muted">{DOC_TYPES.facture.short}</span>}</td>
                  <td className="num font-semibold">{amount(p.payment.montant)}</td>
                  <td><StatusBadge statut={p.payment.statut} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
