import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { db } from "@/db";
import { clients } from "@/db/schema";
import { getReceivables, getSettings } from "@/lib/data";
import { amount, fmtDate, money, num, todayISO } from "@/lib/format";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function RelanceLetterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const clientId = Number(id);
  const [rows, settings, data] = await Promise.all([
    db.select().from(clients).where(eq(clients.id, clientId)).limit(1),
    getSettings(),
    getReceivables(),
  ]);
  const client = rows[0];
  if (!client) notFound();
  const dossier = data.clients.find((c) => c.clientId === clientId);
  const invoices = data.invoices.filter((i) => i.clientId === clientId);
  const total = invoices.reduce((s, i) => s + i.rest, 0);
  const oldest = invoices.reduce((s, i) => Math.max(s, i.retard), 0);

  return (
    <div className="print-root mx-auto max-w-[820px]">
      <div className="no-print mb-3 flex items-center justify-between gap-2">
        <Link href={`/ventes/relances?client=${clientId}`} className="btn btn-outline">Retour aux relances</Link>
        <PrintButton label="Imprimer la lettre de relance" />
      </div>

      <article className="card print-block px-10 py-10 text-[12px] leading-relaxed">
        <header className="flex items-start justify-between gap-6 border-b border-line pb-4">
          <div>
            <div className="text-[15px] font-bold">{settings.companyName}</div>
            <div className="text-[10.5px] text-muted">{settings.address} — {settings.postalCode} {settings.city}</div>
            <div className="text-[10.5px] text-muted">Tél. {settings.phone} · {settings.email}</div>
            <div className="text-[10.5px] text-muted">MF {settings.matriculeFiscal} · RC {settings.rc}</div>
          </div>
          <div className="text-right text-[10.5px] text-muted">
            <div>Djerba, le {fmtDate(todayISO())}</div>
            <div className="mono">Dossier {client.code}</div>
          </div>
        </header>

        <div className="mt-6">
          <div className="font-semibold">{client.raisonSociale}</div>
          <div className="text-[11px] text-muted">{client.adresse}</div>
          <div className="text-[11px] text-muted">{client.ville}</div>
          {client.matriculeFiscal ? <div className="text-[10.5px] text-muted">MF : {client.matriculeFiscal}</div> : null}
        </div>

        <h1 className="mt-8 text-[14px] font-bold uppercase tracking-wide">
          Objet : relance pour factures impayées{oldest > 0 ? ` — retard de ${oldest} jours` : ""}
        </h1>

        <p className="mt-4">
          Madame, Monsieur,
        </p>
        <p className="mt-2 text-[11.5px]">
          Sauf erreur de notre part, notre compte présente un solde de <b>{money(total)}</b> au titre des factures
          ci-dessous, arrivées à échéance. Nous vous remercions de bien vouloir procéder au règlement dans les meilleurs
          délais, ou de nous contacter si un échelonnement vous était nécessaire.
        </p>

        <table className="mt-4 w-full border-collapse text-[11px]">
          <thead>
            <tr className="bg-canvas">
              <th className="border border-line px-2 py-1 text-left">Facture</th>
              <th className="border border-line px-2 py-1 text-left">Date</th>
              <th className="border border-line px-2 py-1 text-left">Échéance</th>
              <th className="border border-line px-2 py-1 text-right">Total TTC</th>
              <th className="border border-line px-2 py-1 text-right">Déjà réglé</th>
              <th className="border border-line px-2 py-1 text-right">Reste dû</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((i) => (
              <tr key={i.id}>
                <td className="border border-line px-2 py-1 mono">{i.numero}</td>
                <td className="border border-line px-2 py-1">{fmtDate(i.date)}</td>
                <td className="border border-line px-2 py-1">{fmtDate(i.dateEcheance)}</td>
                <td className="border border-line px-2 py-1 text-right tabular-nums">{amount(i.totalTtc)}</td>
                <td className="border border-line px-2 py-1 text-right tabular-nums">{amount(i.totalPaye)}</td>
                <td className="border border-line px-2 py-1 text-right font-semibold tabular-nums">{amount(i.rest)}</td>
              </tr>
            ))}
            <tr>
              <td colSpan={5} className="border border-line px-2 py-1 text-right font-semibold">Total dû</td>
              <td className="border border-line px-2 py-1 text-right font-bold tabular-nums">{amount(total)}</td>
            </tr>
          </tbody>
        </table>

        <div className="mt-4 text-[11px] text-muted">
          <div><b className="text-ink">Coordonnées bancaires :</b> {settings.bank} — RIB {settings.rib}</div>
          <div><b className="text-ink">Conditions :</b> règlement à {client.conditionsPaiement} jours · plafond accordé {num(client.plafondCredit) > 0 ? money(client.plafondCredit) : "non plafonné"}</div>
          {dossier ? <div><b className="text-ink">Encours global :</b> {money(dossier.rest)} sur {dossier.nb} facture(s), dont {money(dossier.b90)} de plus de 60 jours.</div> : null}
        </div>

        <p className="mt-4 text-[11.5px]">
          Nous restons à votre disposition pour tout complément d&apos;information et vous prions d&apos;agréer nos salutations distinguées.
        </p>

        <div className="mt-8 flex justify-end">
          <div className="text-center text-[10.5px] text-muted">
            <div className="mb-10 font-semibold text-ink">Le service comptabilité</div>
            <div className="border-t border-dashed border-line pt-1">Cachet et signature</div>
          </div>
        </div>

        <p className="mt-6 border-t border-line pt-3 text-[9.5px] text-muted">{settings.legalMentions}</p>
      </article>
    </div>
  );
}
