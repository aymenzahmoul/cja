import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, Empty, InfoRow, PageHeader, Stat, StatusBadge } from "@/components/ui";
import { SupplierForm } from "@/components/forms";
import { getSupplierDetail } from "@/lib/data";
import { DOC_TYPES, PAYMENT_MODES, amount, fmtDate, money } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SupplierDetailPage({ params }: { params: Promise<{ id: string }> }) {  await requirePermission("fournisseurs");

  const { id } = await params;
  const detail = await getSupplierDetail(Number(id));
  if (!detail) notFound();
  const { supplier, documents, payments, achats, paye, solde } = detail;

  return (
    <>
      <PageHeader eyebrow={`Fournisseur ${supplier.code}`} title={supplier.raisonSociale} subtitle={`${supplier.ville ?? ""} · livraison habituelle ${supplier.delaiLivraison} jours`}>
        <Link href={`/achats/nouveau?type=commande_fournisseur&supplierId=${supplier.id}`} className="btn btn-primary">Nouvelle commande</Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Achats TTC" value={amount(achats)} suffix="TND" tone="violet" icon="↓" />
        <Stat label="Règlements" value={amount(paye)} suffix="TND" tone="green" icon="✓" />
        <Stat label="Solde à payer" value={amount(solde)} suffix="TND" tone={solde > 0 ? "amber" : "green"} icon="⌛" />
        <Stat label="Documents" value={String(documents.length)} hint={`${documents.filter((d) => d.type === "commande_fournisseur").length} commandes`} tone="blue" icon="▤" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Coordonnées" subtitle="Fiche fournisseur">
          <InfoRow label="Matricule fiscal" value={<span className="mono">{supplier.matriculeFiscal ?? "—"}</span>} />
          <InfoRow label="Adresse" value={supplier.adresse ?? "—"} />
          <InfoRow label="Ville" value={supplier.ville ?? "—"} />
          <InfoRow label="Téléphone" value={supplier.telephone ?? "—"} />
          <InfoRow label="E-mail" value={supplier.email ?? "—"} />
          <InfoRow label="Contact" value={supplier.contactNom ?? "—"} />
          <InfoRow label="Créé le" value={fmtDate(String(supplier.createdAt))} />
        </Card>
        <Card className="lg:col-span-2" title="Conditions d'achat" subtitle="Délais et modalités négociées">
          <InfoRow label="Délai de livraison habituel" value={`${supplier.delaiLivraison} jours`} />
          <InfoRow label="Conditions d'achat" value={supplier.conditionsAchat ?? "—"} />
          <InfoRow label="Notes" value={supplier.notes ?? "—"} />
          <div className="mt-3">
            <Link href={`/achats?type=commande_fournisseur`} className="btn btn-outline btn-sm">Voir les commandes d&apos;achat</Link>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Documents d'achat" subtitle="Demandes, commandes, réceptions et factures" bodyClassName="">
          <div className="scroll-x">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Numéro</th>
                  <th>Type</th>
                  <th>Date</th>
                  <th>Échéance</th>
                  <th className="num">Total TTC</th>
                  <th className="num">Payé</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((d) => (
                  <tr key={d.id}>
                    <td><Link href={`/achats/${d.id}`} className="link mono">{d.numero}</Link></td>
                    <td className="text-muted">{DOC_TYPES[d.type]?.short}</td>
                    <td>{fmtDate(d.date)}</td>
                    <td className="text-muted">{fmtDate(d.dateEcheance)}</td>
                    <td className="num font-semibold">{amount(d.totalTtc)}</td>
                    <td className="num">{amount(d.totalPaye)}</td>
                    <td><StatusBadge statut={d.statut} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {documents.length === 0 ? <div className="p-4"><Empty>Aucun document.</Empty></div> : null}
        </Card>
        <Card title="Règlements fournisseur" bodyClassName="">
          {payments.length === 0 ? (
            <div className="p-4"><Empty>Aucun décaissement enregistré.</Empty></div>
          ) : (
            <ul className="divide-y divide-line">
              {payments.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-[12px]">
                  <div>
                    <div className="font-semibold">{money(p.montant)}</div>
                    <div className="text-[11px] text-muted">{PAYMENT_MODES[p.mode] ?? p.mode} · {fmtDate(p.date)}</div>
                  </div>
                  <Badge tone={p.statut === "encaisse" ? "green" : "amber"}>{p.reference ?? p.statut}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <details className="card mt-4">
        <summary className="card-head cursor-pointer list-none">
          <h2 className="card-title">Modifier la fiche fournisseur</h2>
          <span className="btn btn-outline btn-sm">Éditer</span>
        </summary>
        <div className="card-body border-t border-line"><SupplierForm supplier={supplier} /></div>
      </details>
    </>
  );
}
