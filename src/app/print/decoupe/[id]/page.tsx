import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { getArticles, getCutOrder, getSettings } from "@/lib/data";
import { amount, fmtDate, num, optimizeBars, qty } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PrintCutSheet({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [order, settings, articles] = await Promise.all([getCutOrder(Number(id)), getSettings(), getArticles()]);
  if (!order) notFound();
  const article = articles.find((a) => a.id === order.articleId);
  const plan = optimizeBars(order.pieces.map((p) => ({ designation: p.designation, longueur: num(p.longueur), quantite: p.quantite })), num(order.longueurBarre) || 6000);
  const totalPieces = order.pieces.reduce((s, p) => s + p.quantite, 0);
  const poids = order.pieces.reduce((s, p) => s + num(p.poids), 0);

  return (
    <div className="print-root mx-auto max-w-[860px]">
      <div className="no-print mb-3 flex items-center justify-between gap-2">
        <Link href={`/production/${order.id}`} className="btn btn-outline">Retour à l&apos;ordre</Link>
        <PrintButton label="Imprimer la fiche de découpe" />
      </div>

      <article className="card print-block px-8 py-8">
        <header className="flex items-start justify-between gap-6 border-b-2 border-ink pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-ink text-[15px] font-black text-white">CA</div>
            <div>
              <div className="text-[16px] font-bold leading-tight">{settings.companyName}</div>
              <div className="text-[10.5px] text-muted">{settings.address} · {settings.postalCode} {settings.city}</div>
              <div className="text-[10.5px] text-muted">Atelier de découpe & transformation aluminium</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[18px] font-bold uppercase tracking-wide">Fiche de découpe</div>
            <div className="mono text-[13px] font-semibold">{order.numero}</div>
            <div className="text-[11px] text-muted">{fmtDate(order.date)} · statut : {order.statut}</div>
          </div>
        </header>

        <section className="mt-4 grid grid-cols-2 gap-x-8 gap-y-1 text-[11px]">
          <div><span className="text-muted">Matière : </span><b>{order.articleRef} — {order.articleName}</b></div>
          <div><span className="text-muted">Longueur de barre : </span><b>{num(order.longueurBarre)} mm</b></div>
          <div><span className="text-muted">Client : </span><b>{order.clientName ?? "usage interne"}</b></div>
          <div><span className="text-muted">Barres à prélever : </span><b>{order.nombreBarres}</b></div>
          <div><span className="text-muted">Opérateur : </span><b>{order.operateur ?? "____________"}</b></div>
          <div><span className="text-muted">Marge de chute : </span><b>{num(order.margeChute)} %</b></div>
          <div><span className="text-muted">Poids au mètre : </span><b>{num(article?.poidsParMetre).toFixed(3)} kg/ml</b></div>
          <div><span className="text-muted">Valeur matière indicative : </span><b>{amount(num(article?.prixAchat) * num(order.nombreBarres) * num(order.longueurBarre) / 1000)} TND</b></div>
        </section>

        <h2 className="mt-5 mb-1 text-[12px] font-bold uppercase tracking-wide">1. Liste des pièces ({totalPieces} pièces · {poids.toFixed(3)} kg)</h2>
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr className="bg-ink text-white">
              <th className="px-2 py-1.5 text-left">#</th>
              <th className="px-2 py-1.5 text-left">Désignation</th>
              <th className="px-2 py-1.5 text-right">Longueur (mm)</th>
              <th className="px-2 py-1.5 text-right">Largeur (mm)</th>
              <th className="px-2 py-1.5 text-right">Qté</th>
              <th className="px-2 py-1.5 text-right">Poids (kg)</th>
              <th className="px-2 py-1.5 text-center">Coupé</th>
            </tr>
          </thead>
          <tbody>
            {order.pieces.map((p) => (
              <tr key={p.id} className="border-b border-line">
                <td className="px-2 py-1.5 text-muted">{p.ordre}</td>
                <td className="px-2 py-1.5 font-medium">{p.designation}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{num(p.longueur)}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{p.largeur ? num(p.largeur) : "—"}</td>
                <td className="px-2 py-1.5 text-right font-semibold tabular-nums">{p.quantite}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{num(p.poids).toFixed(3)}</td>
                <td className="px-2 py-1.5 text-center">☐</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2 className="mt-5 mb-1 text-[12px] font-bold uppercase tracking-wide">2. Plan de barres optimisé ({plan.barCount} barres · rendement {plan.yieldPct.toFixed(1)} %)</h2>
        <div className="space-y-1.5">
          {plan.bars.map((bar, idx) => (
            <div key={idx} className="rounded border border-line p-1.5">
              <div className="mb-1 flex justify-between text-[9.5px] text-muted">
                <span className="font-semibold text-ink">Barre {idx + 1}</span>
                <span>utile {bar.used} mm · chute {bar.waste} mm</span>
              </div>
              <div className="flex h-5 w-full overflow-hidden rounded bg-canvas">
                {bar.pieces.map((piece, pi) => (
                  <div key={pi} className="flex items-center justify-center border-r border-white bg-petrol/80 text-[8px] font-semibold text-white" style={{ width: `${(piece.longueur / Math.max(1, num(order.longueurBarre))) * 100}%` }}>
                    {piece.longueur}
                  </div>
                ))}
                <div className="bg-accent/25" style={{ width: `${(bar.waste / Math.max(1, num(order.longueurBarre))) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>

        <h2 className="mt-5 mb-1 text-[12px] font-bold uppercase tracking-wide">3. Chutes & contrôle</h2>
        <div className="grid grid-cols-2 gap-4 text-[10.5px]">
          <table className="w-full border-collapse">
            <thead><tr className="bg-canvas"><th className="border border-line px-2 py-1 text-left">Chute (mm)</th><th className="border border-line px-2 py-1 text-left">Quantité</th><th className="border border-line px-2 py-1 text-left">Réutilisable ?</th></tr></thead>
            <tbody>
              {[0, 1, 2, 3].map((i) => <tr key={i}><td className="h-6 border border-line" /><td className="border border-line" /><td className="border border-line" /></tr>)}
            </tbody>
          </table>
          <div className="text-[10px] text-muted">
            <p>Total métrage utile : <b className="text-ink">{(plan.totalUsed / 1000).toFixed(3)} ml</b></p>
            <p>Total chutes : <b className="text-ink">{(plan.totalWaste / 1000).toFixed(3)} ml</b></p>
            <p className="mt-2">{order.notes ?? "Aucune instruction particulière."}</p>
            <div className="mt-6 flex justify-between gap-4">
              <div className="flex-1 border-t border-dashed border-line pt-1">Opérateur</div>
              <div className="flex-1 border-t border-dashed border-line pt-1">Contrôle qualité</div>
            </div>
          </div>
        </div>

        <div className="mt-4 text-center text-[9px] text-muted">
          {settings.companyName} — MF {settings.matriculeFiscal} · RC {settings.rc} · Tél. {settings.phone} · Fiche générée par l&apos;ERP
        </div>
      </article>
    </div>
  );
}
