import Link from "next/link";
import { Alert, Badge, Card, Empty, InfoRow, Money, PageHeader, StatusBadge } from "@/components/ui";
import { addPaymentAction, convertDocumentAction, deleteDocumentAction, updateDocumentStatusAction } from "@/lib/actions";
import type { getDocumentDetail } from "@/lib/data";
import { DOC_TYPES, PAYMENT_MODES, STATUS_LABELS, UNITE_SHORT, amount, fmtDate, money, num, qty, todayISO } from "@/lib/format";

type Detail = NonNullable<Awaited<ReturnType<typeof getDocumentDetail>>>;

const CONVERSIONS: Record<string, { target: string; label: string }[]> = {
  devis: [
    { target: "commande_client", label: "Convertir en bon de commande" },
    { target: "facture", label: "Facturer directement" },
  ],
  commande_client: [
    { target: "bl", label: "Générer le bon de livraison" },
    { target: "facture", label: "Facturer la commande" },
  ],
  bl: [{ target: "facture", label: "Facturer le BL" }],
  facture: [{ target: "avoir", label: "Créer un avoir / retour" }],
  demande_achat: [{ target: "commande_fournisseur", label: "Convertir en commande fournisseur" }],
  commande_fournisseur: [{ target: "reception", label: "Saisir la réception" }],
  reception: [{ target: "facture_fournisseur", label: "Enregistrer la facture fournisseur" }],
};

const NEXT_STATUS: Record<string, { value: string; label: string }> = {
  devis: { value: "envoye", label: "Marquer comme envoyé" },
  commande_client: { value: "valide", label: "Confirmer la commande" },
  bl: { value: "livre", label: "Marquer livré (stock)" },
  facture: { value: "emise", label: "Valider la facture (stock)" },
  avoir: { value: "valide", label: "Valider l'avoir (retour stock)" },
  demande_achat: { value: "valide", label: "Valider la demande" },
  commande_fournisseur: { value: "valide", label: "Confirmer la commande" },
  reception: { value: "receptionne", label: "Valider la réception (stock)" },
  facture_fournisseur: { value: "emise", label: "Comptabiliser la facture" },
};

export function DocumentDetail({ detail, mode }: { detail: Detail; mode: "vente" | "achat" }) {
  const { doc, client, supplier, lines, related, parent, payments, warehouse } = detail;
  const isPurchase = mode === "achat";
  const rest = Math.max(0, num(doc.totalTtc) - num(doc.totalPaye));
  const conversions = CONVERSIONS[doc.type] ?? [];
  const next = NEXT_STATUS[doc.type];
  const partyName = isPurchase ? supplier?.raisonSociale : client?.raisonSociale;
  const partyLink = isPurchase ? (supplier ? `/fournisseurs/${supplier.id}` : null) : client ? `/clients/${client.id}` : null;
  const backHref = isPurchase ? "/achats" : "/ventes";

  return (
    <>
      <PageHeader
        eyebrow={`${DOC_TYPES[doc.type]?.label ?? doc.type} · ${doc.numero}`}
        title={partyName ?? "Document"}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge statut={doc.statut} />
            <span>Émis le {fmtDate(doc.date)}</span>
            {doc.dateEcheance ? <span>· échéance {fmtDate(doc.dateEcheance)}</span> : null}
            {doc.dateValidite ? <span>· validité {fmtDate(doc.dateValidite)}</span> : null}
            <span>· dépôt {warehouse?.nom ?? "—"}</span>
            {doc.stockApplied ? <Badge tone="green">Stock mouvementé</Badge> : <Badge tone="slate">Stock non mouvementé</Badge>}
          </span>
        }
      >
        <Link href={backHref} className="btn btn-ghost">Retour</Link>
        <Link href={`/print/document/${doc.id}`} target="_blank" className="btn btn-outline">Imprimer / PDF</Link>
        {conversions.map((c) => (
          <form key={c.target} action={convertDocumentAction}>
            <input type="hidden" name="id" value={doc.id} />
            <input type="hidden" name="target" value={c.target} />
            <button className={`btn ${c === conversions[0] ? "btn-primary" : "btn-outline"}`}>{c.label}</button>
          </form>
        ))}
      </PageHeader>

      <div className="grid gap-4 xl:grid-cols-[1fr_330px]">
        <div className="space-y-4">
          <Card title="Informations" subtitle="Tiers, conditions et traçabilité">
            <div className="grid gap-x-6 sm:grid-cols-2">
              <div>
                <InfoRow label={isPurchase ? "Fournisseur" : "Client"} value={partyLink ? <Link href={partyLink} className="link">{partyName}</Link> : partyName ?? "—"} />
                <InfoRow label="Matricule fiscal" value={<span className="mono">{isPurchase ? supplier?.matriculeFiscal ?? "—" : client?.matriculeFiscal ?? "—"}</span>} />
                <InfoRow label="Contact" value={(isPurchase ? supplier?.contactNom : client?.contactNom) ?? "—"} />
                <InfoRow label="Téléphone" value={(isPurchase ? supplier?.telephone : client?.telephone) ?? "—"} />
                <InfoRow label="Adresse" value={(isPurchase ? supplier?.adresse : client?.adresse) ?? "—"} />
              </div>
              <div>
                <InfoRow label="Numéro" value={<span className="mono">{doc.numero}</span>} />
                <InfoRow label="Référence externe" value={doc.referenceExterne ?? "—"} />
                <InfoRow label="Date" value={fmtDate(doc.date)} />
                <InfoRow label="Conditions de règlement" value={isPurchase ? `${supplier?.delaiLivraison ?? 0} j de livraison` : `${client?.conditionsPaiement ?? 0} jours`} />
                <InfoRow label="Document d'origine" value={parent ? <Link href={`${isPurchase ? "/achats" : "/ventes"}/${parent.id}`} className="link mono">{parent.numero}</Link> : "—"} />
              </div>
            </div>
            {doc.notes ? <div className="mt-3"><Alert tone="slate">{doc.notes}</Alert></div> : null}
          </Card>

          <Card title="Lignes" subtitle={`${lines.length} ligne(s) — ${qty(doc.totalPoids)} kg estimés`} bodyClassName="">
            <div className="scroll-x">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>#</th><th>Référence / désignation</th><th>Dimensions</th><th className="num">Qté</th><th className="num">Poids</th>
                    <th className="num">PU HT</th><th className="num">Remise</th><th className="num">TVA</th><th className="num">Total HT</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l) => (
                    <tr key={l.id}>
                      <td className="text-muted">{l.position}</td>
                      <td className="max-w-[320px]">
                        <div className="font-medium">{l.designation}</div>
                        <div className="mono text-[10.5px] text-muted">
                          {l.reference ?? "ligne libre"} {l.surMesure ? "· sur mesure" : ""}
                        </div>
                      </td>
                      <td className="text-[11.5px] text-muted">
                        {l.dimension ?? "—"}
                        {l.longueur ? <div>{num(l.longueur)} mm{l.largeur ? ` × ${num(l.largeur)} mm` : ""}{l.nombre ? ` × ${qty(l.nombre)}` : ""}</div> : null}
                      </td>
                      <td className="num">{qty(l.quantite)} <span className="text-[10px] text-muted">{UNITE_SHORT[l.unite]}</span></td>
                      <td className="num text-muted">{num(l.poids).toFixed(3)} kg</td>
                      <td className="num">{amount(l.prixUnitaire)}</td>
                      <td className="num text-muted">{num(l.remisePct) ? `${amount(l.remisePct)} %` : "—"}</td>
                      <td className="num text-muted">{amount(l.tva)} %</td>
                      <td className="num font-semibold">{amount(l.totalHt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {lines.length === 0 ? <div className="p-4"><Empty>Aucune ligne.</Empty></div> : null}
          </Card>

          {related.length > 0 ? (
            <Card title="Documents liés" subtitle="Suivi de la chaîne documentaire" bodyClassName="">
              <ul className="divide-y divide-line">
                {related.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-[12.5px]">
                    <div>
                      <Link href={`${["demande_achat", "commande_fournisseur", "reception", "facture_fournisseur"].includes(r.type) ? "/achats" : "/ventes"}/${r.id}`} className="link mono">{r.numero}</Link>
                      <span className="ml-2 text-muted">{DOC_TYPES[r.type]?.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{amount(r.totalTtc)}</span>
                      <StatusBadge statut={r.statut} />
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <Card title="Règlements" subtitle={`${payments.length} règlement(s) — reste ${money(rest)}`} bodyClassName="">
            {payments.length === 0 ? (
              <div className="p-4"><Empty>Aucun règlement enregistré pour ce document.</Empty></div>
            ) : (
              <table className="tbl">
                <thead><tr><th>Date</th><th>Mode</th><th>Référence</th><th>Échéance</th><th className="num">Montant</th><th>Statut</th></tr></thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td>{fmtDate(p.date)}</td>
                      <td>{PAYMENT_MODES[p.mode] ?? p.mode}</td>
                      <td className="mono text-[11px]">{p.reference ?? "—"}</td>
                      <td className="text-muted">{fmtDate(p.echeance)}</td>
                      <td className="num font-semibold">{amount(p.montant)}</td>
                      <td><StatusBadge statut={p.statut} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {["facture", "facture_fournisseur"].includes(doc.type) && doc.statut !== "annule" ? (
              <div className="border-t border-line p-4">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
                  {isPurchase ? "Enregistrer un décaissement" : "Enregistrer un encaissement"}
                </div>
                <form action={addPaymentAction} className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
                  <input type="hidden" name="documentId" value={doc.id} />
                  <input type="hidden" name="sens" value={isPurchase ? "decaissement" : "encaissement"} />
                  <input type="hidden" name={isPurchase ? "supplierId" : "clientId"} value={(isPurchase ? supplier?.id : client?.id) ?? ""} />
                  <input type="hidden" name="redirectTo" value={`${isPurchase ? "/achats" : "/ventes"}/${doc.id}`} />
                  <label className="field block"><span className="label">Date</span><input type="date" name="date" defaultValue={todayISO()} className="input input-sm" /></label>
                  <label className="field block"><span className="label">Mode</span>
                    <select name="mode" className="input input-sm">
                      {Object.entries(PAYMENT_MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </label>
                  <label className="field block"><span className="label">Montant TND</span><input type="number" step="0.001" min="0" name="montant" defaultValue={rest.toFixed(3)} className="input input-sm" /></label>
                  <label className="field block"><span className="label">Référence</span><input name="reference" className="input input-sm" placeholder="CHQ, VIR…" /></label>
                  <label className="field block"><span className="label">Statut</span>
                    <select name="statut" className="input input-sm">
                      <option value="encaisse">Encaissé / payé</option>
                      <option value="a_encaisser">À encaisser (traite)</option>
                    </select>
                  </label>
                  <div className="flex items-end"><button className="btn btn-primary btn-sm w-full">Enregistrer</button></div>
                </form>
              </div>
            ) : null}
          </Card>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-16 xl:self-start">
          <Card title="Récapitulatif financier">
            <div className="space-y-1.5 text-[12.5px]">
              <Row label="Total HT" value={amount(doc.totalHt)} />
              <Row label="Remises" value={`− ${amount(doc.totalRemise)}`} />
              <Row label="TVA" value={amount(doc.totalTva)} />
              <Row label="Timbre fiscal" value={amount(doc.timbre)} />
              <div className="my-1 border-t border-line" />
              <div className="flex items-baseline justify-between">
                <span className="font-semibold">Total TTC</span>
                <span className="text-[16px] font-bold tabular-nums">{amount(doc.totalTtc)} <span className="text-[10px] text-muted">TND</span></span>
              </div>
              <Row label="Déjà réglé" value={amount(doc.totalPaye)} />
              <Row label="Reste dû" value={amount(rest)} />
              <div className="my-1 border-t border-line" />
              <Row label="Poids total" value={`${num(doc.totalPoids).toFixed(3)} kg`} />
              <Row label="Remise globale" value={`${amount(doc.remiseGlobalePct)} %`} />
            </div>
          </Card>

          <Card title="Actions">
            <div className="space-y-2">
              {next && doc.statut !== "annule" && doc.statut !== next.value ? (
                <form action={updateDocumentStatusAction}>
                  <input type="hidden" name="id" value={doc.id} />
                  <input type="hidden" name="statut" value={next.value} />
                  <button className="btn btn-primary w-full">{next.label}</button>
                </form>
              ) : null}
              {doc.statut !== "annule" ? (
                <form action={updateDocumentStatusAction}>
                  <input type="hidden" name="id" value={doc.id} />
                  <input type="hidden" name="statut" value="annule" />
                  <button className="btn btn-outline w-full">Annuler le document</button>
                </form>
              ) : null}
              {!doc.stockApplied ? (
                <form action={deleteDocumentAction}>
                  <input type="hidden" name="id" value={doc.id} />
                  <button className="btn btn-danger w-full">Supprimer le brouillon</button>
                </form>
              ) : null}
              <Link href={`/print/document/${doc.id}`} target="_blank" className="btn btn-dark w-full">Imprimer le document</Link>
            </div>
            <p className="mt-3 text-[10.5px] leading-snug text-muted">
              Document généré par l&apos;ERP Comptoir Jerba d&apos;Aluminium. Les mentions légales proviennent des paramètres de l&apos;entreprise.
            </p>
          </Card>

          {isPurchase && supplier ? (
            <Card title="Fournisseur">
              <InfoRow label="Délai" value={`${supplier.delaiLivraison} jours`} />
              <InfoRow label="Conditions" value={supplier.conditionsAchat ?? "—"} />
              <InfoRow label="Ville" value={supplier.ville ?? "—"} />
              <div className="mt-2"><Link href={`/fournisseurs/${supplier.id}`} className="btn btn-outline btn-sm w-full">Ouvrir la fiche</Link></div>
            </Card>
          ) : null}
          {!isPurchase && client ? (
            <Card title="Client">
              <InfoRow label="Catégorie" value={client.categorie} />
              <InfoRow label="Conditions" value={`${client.conditionsPaiement} jours`} />
              <InfoRow label="Plafond" value={money(client.plafondCredit)} />
              <div className="mt-2"><Link href={`/clients/${client.id}`} className="btn btn-outline btn-sm w-full">Ouvrir la fiche</Link></div>
            </Card>
          ) : null}

          {doc.conditions ? (
            <Card title="Conditions du document">
              <p className="text-[11.5px] leading-snug text-muted">{doc.conditions}</p>
            </Card>
          ) : null}
          <div className="text-center text-[10.5px] text-muted">Statut : {STATUS_LABELS[doc.statut] ?? doc.statut}</div>
        </aside>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted">{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
