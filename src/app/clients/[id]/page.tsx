import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, Empty, InfoRow, Money, PageHeader, Progress, Stat, StatusBadge } from "@/components/ui";
import { ClientForm } from "@/components/forms";
import { getClientDetail } from "@/lib/data";
import { CATEGORIES_CLIENT, DOC_TYPES, NIVEAUX, PAYMENT_MODES, STATUS_LABELS, amount, fmtDate, money, num, qty } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {  await requirePermission("clients");

  const { id } = await params;
  const detail = await getClientDetail(Number(id));
  if (!detail) notFound();
  const { client, documents, payments, caTtc, encaisse, solde, avoirs, topArticles } = detail;
  const plafond = num(client.plafondCredit);
  const enRetard = documents.filter(
    (d) => d.type === "facture" && d.dateEcheance && d.dateEcheance < new Date().toISOString().slice(0, 10) && num(d.totalTtc) - num(d.totalPaye) > 0.001,
  ).length;

  return (
    <>
      <PageHeader
        eyebrow={`Client ${client.code}`}
        title={client.raisonSociale}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={client.categorie === "revendeur" ? "violet" : client.categorie === "particulier" ? "slate" : "teal"}>
              {CATEGORIES_CLIENT[client.categorie]?.label ?? client.categorie}
            </Badge>
            <span>{NIVEAUX[client.niveauPrix]} · paiement {client.conditionsPaiement} j</span>
            {client.actif ? null : <Badge tone="red">Inactif</Badge>}
          </span>
        }
      >
        <Link href={`/ventes/nouveau?type=devis&clientId=${client.id}`} className="btn btn-outline">Nouveau devis</Link>
        <Link href={`/ventes/nouveau?type=facture&clientId=${client.id}`} className="btn btn-primary">Facturer</Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="CA TTC cumulé" value={amount(caTtc)} suffix="TND" tone="teal" icon="↑" />
        <Stat label="Encaissements" value={amount(encaisse)} suffix="TND" tone="green" icon="✓" />
        <Stat label="Solde dû" value={amount(solde)} suffix="TND" tone={solde > 0 ? "amber" : "green"} icon="⌛" hint={enRetard ? `${enRetard} facture(s) en retard` : "à jour"} />
        <Stat label="Avoirs / retours" value={amount(avoirs)} suffix="TND" tone="violet" icon="↺" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Coordonnées" subtitle="Fiche client">
          <InfoRow label="Matricule fiscal" value={<span className="mono">{client.matriculeFiscal ?? "—"}</span>} />
          <InfoRow label="Adresse" value={client.adresse ?? "—"} />
          <InfoRow label="Ville" value={client.ville ?? "—"} />
          <InfoRow label="Téléphone" value={client.telephone ?? "—"} />
          <InfoRow label="E-mail" value={client.email ?? "—"} />
          <InfoRow label="Contact" value={client.contactNom ?? "—"} />
          <InfoRow label="Créé le" value={fmtDate(String(client.createdAt))} />
        </Card>

        <Card title="Encours & risque" subtitle="Suivi du plafond de crédit">
          <div className="mb-2 flex items-baseline justify-between">
            <span className="text-[12px] text-muted">Encours actuel</span>
            <span className="text-[15px] font-semibold">{money(Math.max(0, solde))}</span>
          </div>
          <Progress value={Math.max(0, solde)} max={plafond || Math.max(1, solde)} tone={plafond > 0 && solde > plafond ? "red" : "teal"} />
          <div className="mt-1 text-[11px] text-muted">
            Plafond accordé : {plafond > 0 ? money(plafond) : "aucun plafond"} · disponible {plafond > 0 ? money(Math.max(0, plafond - solde)) : "—"}
          </div>
          <div className="mt-4 space-y-1">
            <InfoRow label="Dernière commande" value={fmtDate(detail.derniereCommande)} />
            <InfoRow label="Conditions de paiement" value={`${client.conditionsPaiement} jours`} />
            <InfoRow label="Documents émis" value={qty(documents.length)} />
            <InfoRow label="Notes" value={client.notes ?? "—"} />
          </div>
        </Card>

        <Card title="Articles les plus achetés" subtitle="Sur factures et BL">
          {topArticles.length === 0 ? (
            <Empty>Aucun historique d'achat.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {topArticles.map((a, idx) => (
                <li key={`${a.reference}-${idx}`} className="flex items-center justify-between gap-2 py-2 text-[12px]">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{a.designation}</div>
                    <div className="mono text-[10.5px] text-muted">{a.reference ?? "—"}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">{amount(a.total)}</div>
                    <div className="text-[10.5px] text-muted">{qty(a.quantite)} unités</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Historique des documents" subtitle="Devis, commandes, BL, factures et avoirs" bodyClassName="">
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
                    <td><Link href={`/ventes/${d.id}`} className="link mono">{d.numero}</Link></td>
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
          {documents.length === 0 ? <div className="p-4"><Empty>Aucun document pour ce client.</Empty></div> : null}
        </Card>

        <Card title="Encaissements" subtitle="Règlements enregistrés" bodyClassName="">
          {payments.length === 0 ? (
            <div className="p-4"><Empty>Aucun encaissement.</Empty></div>
          ) : (
            <ul className="divide-y divide-line">
              {payments.map((p) => (
                <li key={p.id} className="px-4 py-2.5 text-[12px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{money(p.montant)}</span>
                    <Badge tone={p.statut === "encaisse" ? "green" : "amber"}>{STATUS_LABELS[p.statut] ?? p.statut}</Badge>
                  </div>
                  <div className="mt-0.5 flex justify-between text-[11px] text-muted">
                    <span>{PAYMENT_MODES[p.mode] ?? p.mode} · {fmtDate(p.date)}</span>
                    <span className="mono">{p.reference ?? "—"}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-line px-4 py-2.5">
            <Link href={`/ventes?type=facture`} className="btn btn-outline btn-sm w-full">Voir les factures</Link>
          </div>
        </Card>
      </div>

      <details className="card mt-4">
        <summary className="card-head cursor-pointer list-none">
          <div>
            <h2 className="card-title">Modifier la fiche client</h2>
            <p className="mt-0.5 text-[12px] text-muted">Conditions de paiement, plafond, niveau de prix et coordonnées.</p>
          </div>
          <span className="btn btn-outline btn-sm">Éditer</span>
        </summary>
        <div className="card-body border-t border-line">
          <ClientForm client={client} />
        </div>
      </details>
    </>
  );
}
