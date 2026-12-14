import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { Badge, Card, Empty, PageHeader, Progress, Stat, StatusBadge } from "@/components/ui";
import { getDashboard } from "@/lib/data";
import { DOC_TYPES, amount, fmtDate, money, num, qty } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {  await requirePermission("dashboard");

  const d = await getDashboard();
  const maxMonth = Math.max(...d.months.map((m) => Math.max(m.ca, m.encaisse)), 1);
  const alertCount = d.alertes.length;
  const lateTotal = d.impayes.filter((i) => i.retard > 0).reduce((s, i) => s + num(i.totalTtc) - num(i.totalPaye), 0);

  return (
    <>
      <PageHeader
        eyebrow="Pilotage"
        title="Tableau de bord"
        subtitle={`Activité ${d.year} de Comptoir Jerba d'Aluminium — ventes de profilés, tôles, accessoires et travaux de découpe sur mesure.`}
      >
        <Link href="/ventes/nouveau?type=devis" className="btn btn-outline">
          Nouveau devis
        </Link>
        <Link href="/production/nouveau" className="btn btn-primary">
          Ordre de découpe
        </Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <Stat label="CA facturé HT" value={amount(d.caHt)} suffix="TND" hint={`${d.nbFactures} factures · TTC ${amount(d.caTtc)}`} tone="teal" icon="↑" />
        <Stat label="Encaissements" value={amount(d.encaisse)} suffix="TND" hint={`Décaissements ${amount(d.decaisse)} TND`} tone="green" icon="✓" />
        <Stat label="Créances clients" value={amount(d.creances)} suffix="TND" hint={`${d.impayes.length} factures ouvertes`} tone={d.creances > 0 ? "amber" : "green"} icon="⌛" />
        <Stat label="Dettes fournisseurs" value={amount(d.dettes)} suffix="TND" hint="Factures fournisseurs non réglées" tone="violet" icon="↺" />
        <Stat label="Valeur du stock" value={amount(d.valeurStock)} suffix="TND" hint={`${qty(d.stockUnites)} unités · prix d'achat`} tone="blue" icon="▦" />
        <Stat label="Alertes de stock" value={String(alertCount)} hint={`${d.cutList.filter((c) => c.statut !== "termine").length} ordres de découpe ouverts`} tone={alertCount ? "red" : "green"} icon="!" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card
          className="xl:col-span-2"
          title="Chiffre d'affaires & encaissements"
          subtitle="6 derniers mois — TTC en dinars tunisiens"
          action={
            <div className="flex items-center gap-3 text-[11px] text-muted">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-petrol" /> CA facturé</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-accent" /> Encaissé</span>
            </div>
          }
        >
          <div className="flex h-[168px] items-end gap-3 border-b border-line pb-1">
            {d.months.map((m) => (
              <div key={m.key} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-[132px] w-full items-end justify-center gap-1">
                  <div
                    className="w-1/3 min-w-[10px] rounded-t bg-petrol/85"
                    style={{ height: `${Math.max(2, (m.ca / maxMonth) * 100)}%` }}
                    title={`CA ${money(m.ca)}`}
                  />
                  <div
                    className="w-1/3 min-w-[10px] rounded-t bg-accent/85"
                    style={{ height: `${Math.max(2, (m.encaisse / maxMonth) * 100)}%` }}
                    title={`Encaissé ${money(m.encaisse)}`}
                  />
                </div>
                <span className="text-[10.5px] font-medium capitalize text-muted">{m.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 text-[12px] sm:grid-cols-4">
            <div>
              <div className="text-muted">TVA collectée</div>
              <div className="font-semibold">{money(d.tvaCollectee)}</div>
            </div>
            <div>
              <div className="text-muted">Devis en cours</div>
              <div className="font-semibold">{d.devisEnCours.length} · {money(d.devisEnCours.reduce((s, x) => s + num(x.totalTtc), 0))}</div>
            </div>
            <div>
              <div className="text-muted">Clients actifs</div>
              <div className="font-semibold">{d.clientsActifs}</div>
            </div>
            <div>
              <div className="text-muted">Retards de paiement</div>
              <div className={`font-semibold ${lateTotal > 0 ? "text-red-600" : ""}`}>{money(lateTotal)}</div>
            </div>
          </div>
        </Card>

        <Card
          title="Alertes de réapprovisionnement"
          subtitle="Articles au seuil minimum ou en rupture"
          action={<Link href="/stock" className="link text-[11.5px]">Voir le stock</Link>}
          bodyClassName=""
        >
          <div className="max-h-[300px] overflow-y-auto">
            {d.alertes.length === 0 ? (
              <div className="p-4">
                <Empty>Aucune alerte : tous les niveaux de stock sont au-dessus des seuils.</Empty>
              </div>
            ) : (
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Article</th>
                    <th className="num">Stock</th>
                    <th className="num">Seuil</th>
                    <th className="num">Proposé</th>
                  </tr>
                </thead>
                <tbody>
                  {d.alertes.map((a) => (
                    <tr key={a.articleId}>
                      <td>
                        <div className="font-semibold">{a.reference}</div>
                        <div className="max-w-[190px] truncate text-[11px] text-muted">{a.designation}</div>
                      </td>
                      <td className="num font-semibold text-red-600">{qty(a.total)}</td>
                      <td className="num text-muted">{qty(a.seuilMin)}</td>
                      <td className="num font-semibold text-petrol">+{qty(a.suggestion)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="border-t border-line px-4 py-2.5">
            <Link href="/achats/nouveau?type=commande_fournisseur" className="btn btn-outline btn-sm w-full">
              Générer un réapprovisionnement
            </Link>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card
          className="xl:col-span-2"
          title="Derniers documents"
          subtitle="Ventes et achats confondus"
          action={<Link href="/ventes" className="link text-[11.5px]">Tous les documents</Link>}
          bodyClassName=""
        >
          <div className="scroll-x">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Numéro</th>
                  <th>Type</th>
                  <th>Tiers</th>
                  <th>Date</th>
                  <th className="num">Total TTC</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {d.recentDocs.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <Link href={`${DOC_TYPES[doc.type]?.side === "achat" ? "/achats" : "/ventes"}/${doc.id}`} className="link mono">
                        {doc.numero}
                      </Link>
                    </td>
                    <td className="text-muted">{DOC_TYPES[doc.type]?.short ?? doc.type}</td>
                    <td className="max-w-[180px] truncate">{doc.clientName ?? doc.supplierName ?? "—"}</td>
                    <td className="text-muted">{fmtDate(doc.date)}</td>
                    <td className="num font-semibold">{amount(doc.totalTtc)}</td>
                    <td><StatusBadge statut={doc.statut} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Relances & impayés" subtitle="Factures clients non soldées" bodyClassName="">
          <div className="max-h-[268px] overflow-y-auto">
            {d.impayes.length === 0 ? (
              <div className="p-4"><Empty>Aucune facture impayée.</Empty></div>
            ) : (
              <ul className="divide-y divide-line">
                {d.impayes.slice(0, 6).map((f) => (
                  <li key={f.id} className="px-4 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Link href={`/ventes/${f.id}`} className="link mono text-[12px]">{f.numero}</Link>
                      <span className="text-[12px] font-semibold">{money(num(f.totalTtc) - num(f.totalPaye))}</span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-muted">
                      <span className="truncate">{f.clientName}</span>
                      {f.retard > 0 ? (
                        <Badge tone="red">{f.retard} j de retard</Badge>
                      ) : (
                        <span>Échéance {fmtDate(f.dateEcheance)}</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Devis à suivre" subtitle="Brouillons et devis envoyés" bodyClassName="">
          <ul className="divide-y divide-line text-[12.5px]">
            {d.devisEnCours.slice(0, 5).map((dev) => (
              <li key={dev.id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                <div className="min-w-0">
                  <Link href={`/ventes/${dev.id}`} className="link mono">{dev.numero}</Link>
                  <div className="truncate text-[11px] text-muted">{dev.clientName} · validité {fmtDate(dev.dateValidite)}</div>
                </div>
                <div className="text-right">
                  <div className="font-semibold">{amount(dev.totalTtc)}</div>
                  <StatusBadge statut={dev.statut} />
                </div>
              </li>
            ))}
            {d.devisEnCours.length === 0 ? <li className="p-4"><Empty>Aucun devis en attente.</Empty></li> : null}
          </ul>
        </Card>

        <Card title="Atelier de découpe" subtitle="Ordres en cours et à faire" bodyClassName="">
          <ul className="divide-y divide-line text-[12.5px]">
            {d.cutList.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                <div className="min-w-0">
                  <Link href={`/production/${c.id}`} className="link mono">{c.numero}</Link>
                  <div className="truncate text-[11px] text-muted">{c.articleRef} · {c.pieces.length} pièces · {c.operateur ?? "non affecté"}</div>
                </div>
                <StatusBadge statut={c.statut} />
              </li>
            ))}
            {d.cutList.length === 0 ? <li className="p-4"><Empty>Aucun ordre de découpe.</Empty></li> : null}
          </ul>
        </Card>

        <Card title="Meilleurs clients" subtitle="CA cumulé TTC" bodyClassName="">
          <ul className="divide-y divide-line">
            {d.topClients.map((c) => (
              <li key={c.id} className="px-4 py-2.5">
                <div className="flex items-center justify-between gap-2 text-[12.5px]">
                  <Link href={`/clients/${c.id}`} className="truncate font-medium hover:text-petrol">{c.name}</Link>
                  <span className="whitespace-nowrap font-semibold">{money(c.total)}</span>
                </div>
                <div className="mt-1.5">
                  <Progress value={c.total} max={d.topClients[0]?.total ?? 1} />
                </div>
                <div className="mt-1 text-[10.5px] text-muted">{c.count} factures</div>
              </li>
            ))}
            {d.topClients.length === 0 ? <li className="p-4"><Empty>Pas encore de facture.</Empty></li> : null}
          </ul>
        </Card>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-[11.5px] text-muted">
        <span className="font-semibold text-ink">Rappels réglementaires :</span>
        TVA par défaut {amount(d.settings.tvaDefault)} % — timbre fiscal {money(d.settings.timbreFiscal)} · mentions légales à valider avec le cabinet comptable ·{" "}
        <span className="mono">Exercice {d.year}</span> · TVA collectée {money(d.tvaCollectee)} · déclarations mensuelles
      </div>
    </>
  );
}
