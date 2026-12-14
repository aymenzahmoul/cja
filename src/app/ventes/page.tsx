import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { Badge, Card, Empty, PageHeader, Stat, StatusBadge, Tabs } from "@/components/ui";
import { getDocumentsByType, getPayments, VENTE_TYPES } from "@/lib/data";
import { DOC_TYPES, PAYMENT_MODES, STATUS_LABELS, amount, fmtDate, num } from "@/lib/format";

export const dynamic = "force-dynamic";

const TABS = [
  { key: "tous", label: "Tous" },
  { key: "devis", label: "Devis" },
  { key: "commande_client", label: "Commandes" },
  { key: "bl", label: "Bons de livraison" },
  { key: "facture", label: "Factures" },
  { key: "avoir", label: "Avoirs" },
  { key: "reglements", label: "Encaissements" },
];

export default async function SalesPage({ searchParams }: { searchParams: Promise<{ type?: string; ok?: string }> }) {  await requirePermission("ventes");

  const sp = await searchParams;
  const active = sp.type && (VENTE_TYPES.includes(sp.type) || sp.type === "reglements") ? sp.type : "tous";
  const [docs, pays] = await Promise.all([getDocumentsByType(VENTE_TYPES), getPayments()]);
  const filtered = active === "tous" ? docs : docs.filter((d) => d.type === active);
  const encaissements = pays.filter((p) => p.payment.sens === "encaissement");
  const totalTtc = docs.filter((d) => d.type === "facture" && d.statut !== "annule").reduce((s, d) => s + num(d.totalTtc), 0);
  const impaye = docs.filter((d) => d.type === "facture").reduce((s, d) => s + num(d.totalTtc) - num(d.totalPaye), 0);
  const devisTotal = docs.filter((d) => d.type === "devis" && ["brouillon", "envoye"].includes(d.statut)).reduce((s, d) => s + num(d.totalTtc), 0);

  return (
    <>
      <PageHeader eyebrow="Ventes" title="Devis, commandes & factures" subtitle="Cycle commercial complet : devis → bon de commande → bon de livraison → facture → encaissement, avec avoirs et retours.">
        <Link href="/ventes/nouveau?type=devis" className="btn btn-outline">Nouveau devis</Link>
        <Link href="/ventes/nouveau?type=facture" className="btn btn-primary">Nouvelle facture</Link>
      </PageHeader>

      {sp.ok ? <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">Opération effectuée avec succès.</div> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="CA facturé TTC" value={amount(totalTtc)} suffix="TND" tone="teal" icon="↑" />
        <Link href="/ventes/relances" className="block transition hover:-translate-y-0.5">
          <Stat label="Reste à encaisser" value={amount(impaye)} suffix="TND" tone={impaye > 0 ? "amber" : "green"} icon="⌛" hint="Voir les relances" />
        </Link>
        <Stat label="Devis en cours" value={amount(devisTotal)} suffix="TND" tone="blue" icon="▤" hint={`${docs.filter((d) => d.type === "devis" && ["brouillon", "envoye"].includes(d.statut)).length} à convertir`} />
        <Stat label="Encaissements" value={amount(encaissements.reduce((s, p) => s + num(p.payment.montant), 0))} suffix="TND" tone="green" icon="✓" />
      </div>

      <div className="mt-4">
        <Tabs items={TABS.map((t) => ({ href: t.key === "tous" ? "/ventes" : `/ventes?type=${t.key}`, label: t.label, active: active === t.key, count: t.key === "tous" ? docs.length : docs.filter((d) => d.type === t.key).length }))} />
      </div>

      {active === "reglements" ? (
        <Card title="Encaissements clients" subtitle="Espèces, chèque, virement et traite — suivi des échéances" bodyClassName="">
          <div className="scroll-x">
            <table className="tbl">
              <thead><tr><th>Date</th><th>Client</th><th>Mode</th><th>Référence</th><th>Document</th><th>Échéance</th><th className="num">Montant</th><th>Statut</th></tr></thead>
              <tbody>
                {encaissements.map((p) => (
                  <tr key={p.payment.id}>
                    <td>{fmtDate(p.payment.date)}</td>
                    <td className="font-medium">{p.clientName ?? "—"}</td>
                    <td className="text-muted">{PAYMENT_MODES[p.payment.mode] ?? p.payment.mode}</td>
                    <td className="mono text-[11px]">{p.payment.reference ?? "—"}</td>
                    <td>{p.docNumero ? <Link href={`/ventes/${p.payment.documentId}`} className="link mono">{p.docNumero}</Link> : "—"}</td>
                    <td className="text-muted">{fmtDate(p.payment.echeance)}</td>
                    <td className="num font-semibold">{amount(p.payment.montant)}</td>
                    <td><StatusBadge statut={p.payment.statut} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {encaissements.length === 0 ? <div className="p-4"><Empty>Aucun encaissement enregistré.</Empty></div> : null}
        </Card>
      ) : (
        <Card title="Documents de vente" subtitle="Cliquez sur un numéro pour ouvrir le document, l'imprimer et le convertir" bodyClassName="">
          <div className="scroll-x">
            <table className="tbl">
              <thead>
                <tr><th>Numéro</th><th>Type</th><th>Client</th><th>Date</th><th>Validité / échéance</th><th className="num">Total HT</th><th className="num">TVA</th><th className="num">Total TTC</th><th className="num">Payé</th><th>Statut</th><th></th></tr>
              </thead>
              <tbody>
                {filtered.map((d) => (
                  <tr key={d.id}>
                    <td><Link href={`/ventes/${d.id}`} className="link mono">{d.numero}</Link></td>
                    <td><Badge tone={d.type === "facture" ? "violet" : d.type === "avoir" ? "red" : d.type === "bl" ? "green" : "teal"}>{DOC_TYPES[d.type]?.short}</Badge></td>
                    <td className="max-w-[200px] truncate font-medium">{d.clientName ?? "—"}</td>
                    <td className="whitespace-nowrap">{fmtDate(d.date)}</td>
                    <td className="whitespace-nowrap text-[11.5px] text-muted">{fmtDate(d.dateValidite ?? d.dateEcheance)}</td>
                    <td className="num">{amount(d.totalHt)}</td>
                    <td className="num text-muted">{amount(d.totalTva)}</td>
                    <td className="num font-semibold">{amount(d.totalTtc)}</td>
                    <td className="num">{amount(d.totalPaye)}</td>
                    <td><StatusBadge statut={d.statut} /></td>
                    <td className="text-right"><Link href={`/ventes/${d.id}`} className="btn btn-outline btn-sm">Ouvrir</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 ? <div className="p-4"><Empty>Aucun document pour cette catégorie.</Empty></div> : null}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[11px] text-muted">
            <span>{filtered.length} document(s)</span>
            <span>TVA collectée : {amount(filtered.reduce((s, d) => s + (d.type === "avoir" ? -num(d.totalTva) : num(d.totalTva)), 0))} TND · timbres {amount(filtered.reduce((s, d) => s + num(d.timbre), 0))} TND</span>
          </div>
        </Card>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Cycle de vente" subtitle="Conversions disponibles">
          <ol className="space-y-1.5 text-[12px] text-muted">
            <li><b className="text-ink">Devis</b> → commande client ou facture directe (validité paramétrable).</li>
            <li><b className="text-ink">Commande client</b> → bon de livraison (sortie de stock) → facture.</li>
            <li><b className="text-ink">Facture</b> → encaissement (espèces, chèque, virement, traite) et relance des impayés.</li>
            <li><b className="text-ink">Avoir</b> → retour marchandise avec réintégration en stock.</li>
            <li>Les lignes sur mesure conservent dimensions, poids et marge de chute.</li>
          </ol>
        </Card>
        <Card title="Statuts" subtitle="Signification des statuts de documents">
          <div className="flex flex-wrap gap-1.5">
            {["brouillon", "envoye", "valide", "livre", "emise", "partiellement_payee", "payee", "annule"].map((s) => (
              <StatusBadge key={s} statut={s} label={STATUS_LABELS[s]} />
            ))}
          </div>
          <p className="mt-3 text-[11.5px] leading-snug text-muted">
            Une facture validée déduit le stock du dépôt choisi, calcule la TVA à 19 % et applique le timbre fiscal configuré.
            Les mentions légales (MF, RC, RIB) sont reprises automatiquement dans l&apos;en-tête et le pied de facture.
          </p>
        </Card>
      </div>
    </>
  );
}
