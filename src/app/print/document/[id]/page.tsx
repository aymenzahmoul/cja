import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { getDocumentDetail, getSettings } from "@/lib/data";
import { DOC_TYPES, UNITE_SHORT, amount, fmtDate, money, num, qty } from "@/lib/format";

export const dynamic = "force-dynamic";

const TITLES: Record<string, string> = {
  devis: "DEVIS",
  commande_client: "BON DE COMMANDE",
  bl: "BON DE LIVRAISON",
  facture: "FACTURE",
  avoir: "AVOIR / RETOUR",
  demande_achat: "DEMANDE D'ACHAT",
  commande_fournisseur: "COMMANDE FOURNISSEUR",
  reception: "BON DE RÉCEPTION",
  facture_fournisseur: "FACTURE FOURNISSEUR",
};

export default async function PrintDocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [detail, settings] = await Promise.all([getDocumentDetail(Number(id)), getSettings()]);
  if (!detail) notFound();
  const { doc, client, supplier, lines } = detail;
  const isPurchase = ["demande_achat", "commande_fournisseur", "reception", "facture_fournisseur"].includes(doc.type);
  const party = isPurchase ? supplier : client;

  return (
    <div className="print-root mx-auto max-w-[860px]">
      <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link href={`/${isPurchase ? "achats" : "ventes"}/${doc.id}`} className="btn btn-outline">Retour à la fiche</Link>
        <div className="flex gap-2">
          <span className="rounded-lg border border-line bg-white px-3 py-2 text-[11px] text-muted">Format A4 · {doc.numero}</span>
          <PrintButton />
        </div>
      </div>

      <article className="card print-block px-8 py-8">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-ink pb-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-ink text-[15px] font-black text-white">CA</div>
              <div>
                <div className="text-[17px] font-bold leading-tight">{settings.companyName}</div>
                <div className="text-[11px] text-muted">{settings.legalForm} — {settings.address}</div>
                <div className="text-[11px] text-muted">{settings.postalCode} {settings.city} · {settings.country}</div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-x-6 text-[10.5px] text-muted">
              <div>Tél. {settings.phone}</div>
              <div>{settings.email}</div>
              <div>MF : <span className="mono">{settings.matriculeFiscal}</span></div>
              <div>RC : <span className="mono">{settings.rc}</span></div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[19px] font-bold uppercase tracking-[0.06em]">{TITLES[doc.type] ?? DOC_TYPES[doc.type]?.label}</div>
            <div className="mono mt-1 text-[14px] font-semibold">{doc.numero}</div>
            <div className="mt-1 text-[11px] text-muted">Date : {fmtDate(doc.date)}</div>
            {doc.dateValidite ? <div className="text-[11px] text-muted">Valable jusqu&apos;au : {fmtDate(doc.dateValidite)}</div> : null}
            {doc.dateEcheance ? <div className="text-[11px] text-muted">Échéance : {fmtDate(doc.dateEcheance)}</div> : null}
            <div className="mt-1 inline-flex rounded border border-line px-2 py-0.5 text-[10px] font-semibold uppercase">{doc.statut}</div>
          </div>
        </header>

        <section className="mt-5 flex flex-wrap justify-between gap-6">
          <div className="min-w-[240px]">
            <div className="eyebrow mb-1">{isPurchase ? "Fournisseur" : "Client"}</div>
            <div className="text-[13px] font-semibold">{party?.raisonSociale ?? "Client comptant"}</div>
            <div className="text-[11px] text-muted">{party?.adresse}</div>
            <div className="text-[11px] text-muted">{party?.ville}</div>
            <div className="mt-1 text-[10.5px] text-muted">MF : <span className="mono">{party?.matriculeFiscal ?? "—"}</span></div>
            <div className="text-[10.5px] text-muted">Tél. : {party?.telephone ?? "—"}</div>
          </div>
          <div className="min-w-[200px] text-[11px] text-muted">
            <div className="eyebrow mb-1">Détails</div>
            <div>Dépôt : {detail.warehouse?.nom ?? "—"}</div>
            <div>Règlement : {party && "conditionsPaiement" in party ? `${party.conditionsPaiement} jours` : `${supplier?.delaiLivraison ?? 0} jours`}</div>
            {doc.referenceExterne ? <div>Réf. externe : {doc.referenceExterne}</div> : null}
            {detail.parent ? <div>Document d&apos;origine : {detail.parent.numero}</div> : null}
          </div>
        </section>

        <table className="mt-5 w-full border-collapse text-[11px]">
          <thead>
            <tr className="bg-ink text-white">
              <th className="px-2 py-1.5 text-left font-semibold">#</th>
              <th className="px-2 py-1.5 text-left font-semibold">Désignation</th>
              <th className="px-2 py-1.5 text-left font-semibold">Dimensions</th>
              <th className="px-2 py-1.5 text-right font-semibold">Qté</th>
              <th className="px-2 py-1.5 text-right font-semibold">PU HT</th>
              <th className="px-2 py-1.5 text-right font-semibold">Rem.</th>
              <th className="px-2 py-1.5 text-right font-semibold">TVA</th>
              <th className="px-2 py-1.5 text-right font-semibold">Total HT</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.id} className="border-b border-line">
                <td className="px-2 py-1.5 text-muted">{l.position}</td>
                <td className="px-2 py-1.5">
                  <div className="font-medium">{l.designation}</div>
                  <div className="text-[9.5px] text-muted">{l.reference ?? "ligne libre"}{l.surMesure ? " · sur mesure" : ""}</div>
                </td>
                <td className="px-2 py-1.5 text-[10px] text-muted">{l.dimension ?? "—"}{l.longueur ? ` · ${num(l.longueur)} mm` : ""}{l.largeur ? ` × ${num(l.largeur)} mm` : ""}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{qty(l.quantite)} {UNITE_SHORT[l.unite]}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{amount(l.prixUnitaire)}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{num(l.remisePct) ? `${amount(l.remisePct)} %` : "—"}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{amount(l.tva)} %</td>
                <td className="px-2 py-1.5 text-right font-semibold tabular-nums">{amount(l.totalHt)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <section className="mt-5 flex flex-wrap justify-between gap-6">
          <div className="min-w-[260px] max-w-[360px] text-[10px] leading-snug text-muted">
            {doc.notes ? <p className="mb-2"><b className="text-ink">Observations :</b> {doc.notes}</p> : null}
            <p className="mb-1"><b className="text-ink">Conditions :</b> {doc.conditions ?? "—"}</p>
            <p>{settings.legalMentions}</p>
            <p className="mt-2">Poids total estimé : {num(doc.totalPoids).toFixed(3)} kg · Banque : {settings.bank} · RIB : <span className="mono">{settings.rib}</span></p>
          </div>
          <div className="min-w-[240px]">
            <table className="w-full text-[11px]">
              <tbody>
                <tr><td className="py-0.5 text-muted">Total HT</td><td className="py-0.5 text-right font-medium tabular-nums">{amount(doc.totalHt)}</td></tr>
                <tr><td className="py-0.5 text-muted">Remises</td><td className="py-0.5 text-right tabular-nums">− {amount(doc.totalRemise)}</td></tr>
                <tr><td className="py-0.5 text-muted">TVA</td><td className="py-0.5 text-right tabular-nums">{amount(doc.totalTva)}</td></tr>
                <tr><td className="py-0.5 text-muted">Timbre fiscal</td><td className="py-0.5 text-right tabular-nums">{amount(doc.timbre)}</td></tr>
                <tr className="border-t-2 border-ink">
                  <td className="py-1.5 text-[13px] font-bold">TOTAL TTC</td>
                  <td className="py-1.5 text-right text-[13px] font-bold tabular-nums">{money(doc.totalTtc)}</td>
                </tr>
                {["facture", "facture_fournisseur"].includes(doc.type) ? (
                  <>
                    <tr><td className="py-0.5 text-muted">Déjà réglé</td><td className="py-0.5 text-right tabular-nums">{amount(doc.totalPaye)}</td></tr>
                    <tr><td className="py-0.5 font-semibold">Reste dû</td><td className="py-0.5 text-right font-semibold tabular-nums">{amount(num(doc.totalTtc) - num(doc.totalPaye))}</td></tr>
                  </>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="mt-8 flex flex-wrap justify-between gap-8 border-t border-line pt-4 text-[10px] text-muted">
          <div className="min-w-[180px]">
            <div className="mb-8 font-semibold text-ink">{isPurchase ? "Cachet fournisseur" : "Cachet et signature du client"}</div>
            <div className="border-t border-dashed border-line pt-1">Date et signature</div>
          </div>
          <div className="min-w-[180px] text-right">
            <div className="mb-8 font-semibold text-ink">Pour {settings.companyName}</div>
            <div className="border-t border-dashed border-line pt-1">Cachet et signature</div>
          </div>
        </footer>
        <div className="mt-4 text-center text-[9px] text-muted">
          {settings.companyName} — {settings.address}, {settings.postalCode} {settings.city} · MF {settings.matriculeFiscal} · RC {settings.rc} · {settings.phone}
        </div>
      </article>
    </div>
  );
}
