import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { Badge, Card, Empty, PageHeader, Stat, StatusBadge, Tabs } from "@/components/ui";
import { ACHAT_TYPES, getDocumentsByType, getPayments, getStockAlerts } from "@/lib/data";
import { DOC_TYPES, PAYMENT_MODES, amount, fmtDate, num } from "@/lib/format";

export const dynamic = "force-dynamic";

const TABS = [
  { key: "tous", label: "Tous" },
  { key: "demande_achat", label: "Demandes d'achat" },
  { key: "commande_fournisseur", label: "Commandes" },
  { key: "reception", label: "Réceptions" },
  { key: "facture_fournisseur", label: "Factures fournisseurs" },
  { key: "reglements", label: "Décaissements" },
];

export default async function PurchasesPage({ searchParams }: { searchParams: Promise<{ type?: string; ok?: string }> }) {  await requirePermission("achats");

  const sp = await searchParams;
  const active = sp.type && (ACHAT_TYPES.includes(sp.type) || sp.type === "reglements") ? sp.type : "tous";
  const [docs, pays, alerts] = await Promise.all([getDocumentsByType(ACHAT_TYPES), getPayments(), getStockAlerts()]);
  const filtered = active === "tous" ? docs : docs.filter((d) => d.type === active);
  const decaissements = pays.filter((p) => p.payment.sens === "decaissement");
  const factures = docs.filter((d) => d.type === "facture_fournisseur");
  const dettes = factures.reduce((s, d) => s + num(d.totalTtc) - num(d.totalPaye), 0);
  const commandesOuvertes = docs.filter((d) => d.type === "commande_fournisseur" && d.statut !== "annule");

  return (
    <>
      <PageHeader eyebrow="Achats" title="Achats & réapprovisionnement" subtitle="Demandes d'achat, commandes fournisseurs, réceptions partielles avec contrôle des quantités, factures et règlements.">
        <Link href="/achats/nouveau?type=demande_achat" className="btn btn-outline">Demande d&apos;achat</Link>
        <Link href="/achats/nouveau?type=commande_fournisseur" className="btn btn-primary">Nouvelle commande</Link>
      </PageHeader>

      {sp.ok ? <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">Opération effectuée avec succès.</div> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Commandes en cours" value={amount(commandesOuvertes.reduce((s, d) => s + num(d.totalTtc), 0))} suffix="TND" tone="violet" icon="▤" hint={`${commandesOuvertes.length} commandes fournisseurs`} />
        <Stat label="Factures fournisseurs" value={amount(factures.reduce((s, d) => s + num(d.totalTtc), 0))} suffix="TND" tone="blue" icon="↓" hint={`${factures.length} factures`} />
        <Stat label="Dettes à régler" value={amount(dettes)} suffix="TND" tone={dettes > 0 ? "amber" : "green"} icon="⌛" />
        <Stat label="Articles à réapprovisionner" value={String(alerts.length)} tone={alerts.length ? "red" : "green"} icon="!" hint="Propositions générées depuis le stock" />
      </div>

      <div className="mt-4">
        <Tabs items={TABS.map((t) => ({ href: t.key === "tous" ? "/achats" : `/achats?type=${t.key}`, label: t.label, active: active === t.key, count: t.key === "tous" ? docs.length : docs.filter((d) => d.type === t.key).length }))} />
      </div>

      {active === "reglements" ? (
        <Card title="Décaissements fournisseurs" subtitle="Virements, chèques et espèces" bodyClassName="">
          <div className="scroll-x">
            <table className="tbl">
              <thead><tr><th>Date</th><th>Fournisseur</th><th>Mode</th><th>Référence</th><th className="num">Montant</th><th>Statut</th></tr></thead>
              <tbody>
                {decaissements.map((p) => (
                  <tr key={p.payment.id}>
                    <td>{fmtDate(p.payment.date)}</td>
                    <td className="font-medium">{p.supplierName ?? "—"}</td>
                    <td className="text-muted">{PAYMENT_MODES[p.payment.mode] ?? p.payment.mode}</td>
                    <td className="mono text-[11px]">{p.payment.reference ?? "—"}</td>
                    <td className="num font-semibold">{amount(p.payment.montant)}</td>
                    <td><StatusBadge statut={p.payment.statut} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {decaissements.length === 0 ? <div className="p-4"><Empty>Aucun décaissement.</Empty></div> : null}
        </Card>
      ) : (
        <Card title="Documents d'achat" subtitle="Réception partielle ou totale, rapprochement commande / réception / facture" bodyClassName="">
          <div className="scroll-x">
            <table className="tbl">
              <thead>
                <tr><th>Numéro</th><th>Type</th><th>Fournisseur</th><th>Date</th><th>Échéance</th><th className="num">Total HT</th><th className="num">TVA</th><th className="num">Total TTC</th><th className="num">Payé</th><th>Statut</th><th></th></tr>
              </thead>
              <tbody>
                {filtered.map((d) => (
                  <tr key={d.id}>
                    <td><Link href={`/achats/${d.id}`} className="link mono">{d.numero}</Link></td>
                    <td><Badge tone={d.type === "facture_fournisseur" ? "violet" : d.type === "reception" ? "green" : "teal"}>{DOC_TYPES[d.type]?.short}</Badge></td>
                    <td className="max-w-[200px] truncate font-medium">{d.supplierName ?? "—"}</td>
                    <td className="whitespace-nowrap">{fmtDate(d.date)}</td>
                    <td className="whitespace-nowrap text-[11.5px] text-muted">{fmtDate(d.dateEcheance)}</td>
                    <td className="num">{amount(d.totalHt)}</td>
                    <td className="num text-muted">{amount(d.totalTva)}</td>
                    <td className="num font-semibold">{amount(d.totalTtc)}</td>
                    <td className="num">{amount(d.totalPaye)}</td>
                    <td><StatusBadge statut={d.statut} /></td>
                    <td className="text-right"><Link href={`/achats/${d.id}`} className="btn btn-outline btn-sm">Ouvrir</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 ? <div className="p-4"><Empty>Aucun document d&apos;achat.</Empty></div> : null}
        </Card>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Chaîne d'achat" subtitle="De la demande au règlement">
          <ol className="space-y-1.5 text-[12px] text-muted">
            <li><b className="text-ink">Demande d&apos;achat</b> (seuil de stock ou besoin atelier) → commande fournisseur.</li>
            <li><b className="text-ink">Bon de commande fournisseur</b> → réception partielle ou totale (entrée en stock automatique).</li>
            <li><b className="text-ink">Réception</b> → facture fournisseur, avec rapprochement des quantités reçues.</li>
            <li><b className="text-ink">Facture fournisseur</b> → échéance et décaissement (virement, chèque, traite).</li>
          </ol>
        </Card>
        <Card title="Suggestions de réapprovisionnement" subtitle="Basées sur les seuils minimums" bodyClassName="">
          {alerts.length === 0 ? (
            <div className="p-4"><Empty>Aucun article sous seuil.</Empty></div>
          ) : (
            <table className="tbl">
              <thead><tr><th>Article</th><th className="num">Stock</th><th className="num">Suggestion</th></tr></thead>
              <tbody>
                {alerts.slice(0, 6).map((a) => (
                  <tr key={a.articleId}>
                    <td><span className="font-semibold">{a.reference}</span><div className="max-w-[220px] truncate text-[11px] text-muted">{a.designation}</div></td>
                    <td className="num text-red-600">{a.total}</td>
                    <td className="num font-semibold text-petrol">+{a.suggestion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="border-t border-line px-4 py-2.5">
            <Link href="/achats/nouveau?type=commande_fournisseur" className="btn btn-outline btn-sm w-full">Préparer une commande</Link>
          </div>
        </Card>
      </div>
    </>
  );
}
