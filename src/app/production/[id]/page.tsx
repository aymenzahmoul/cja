import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert, Badge, Card, Empty, InfoRow, PageHeader, Progress, Stat, StatusBadge } from "@/components/ui";
import { createOffcutAction, updateCutStatusAction } from "@/lib/actions";
import { getCutOrder, getSettings, getWarehouses, getArticles } from "@/lib/data";
import { UNITE_SHORT, amount, fmtDate, num, optimizeBars, qty } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function CutOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {  await requirePermission("production");

  const { id } = await params;
  const [order, warehouses, articles, settings] = await Promise.all([getCutOrder(Number(id)), getWarehouses(), getArticles(), getSettings()]);
  if (!order) notFound();
  const article = articles.find((a) => a.id === order.articleId);
  const plan = optimizeBars(order.pieces.map((p) => ({ designation: p.designation, longueur: num(p.longueur), quantite: p.quantite })), num(order.longueurBarre) || 6000);
  const chuteWarehouse = warehouses.find((w) => w.type === "chutes") ?? warehouses[0];
  const totalPieces = order.pieces.reduce((s, p) => s + p.quantite, 0);
  const poids = order.pieces.reduce((s, p) => s + num(p.poids), 0);
  const metres = (num(order.nombreBarres) * num(order.longueurBarre)) / 1000;
  const statuses: { value: string; label: string; tone: "outline" | "primary" }[] = [
    { value: "a_faire", label: "À faire", tone: "outline" },
    { value: "en_cours", label: "En cours", tone: "outline" },
    { value: "termine", label: "Terminer (consommer la matière)", tone: "primary" },
  ];

  return (
    <>
      <PageHeader
        eyebrow={`Ordre de découpe · ${order.numero}`}
        title={order.articleName ?? "Ordre de découpe"}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge statut={order.statut} />
            <span>{fmtDate(order.date)}</span>
            <span>· {order.clientName ?? "usage interne"}</span>
            <span>· barres {order.nombreBarres} × {num(order.longueurBarre)} mm</span>
            <span>· marge de chute {num(order.margeChute)} %</span>
          </span>
        }
      >
        <Link href="/production" className="btn btn-ghost">Retour</Link>
        <Link href={`/print/decoupe/${order.id}`} target="_blank" className="btn btn-outline">Fiche de découpe</Link>
        {statuses.filter((s) => s.value !== order.statut).map((s) => (
          <form key={s.value} action={updateCutStatusAction}>
            <input type="hidden" name="id" value={order.id} />
            <input type="hidden" name="statut" value={s.value} />
            <button className={`btn ${s.tone === "primary" ? "btn-primary" : "btn-outline"}`}>{s.label}</button>
          </form>
        ))}
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Pièces à produire" value={qty(totalPieces)} tone="teal" icon="✦" hint={`${order.pieces.length} lignes de découpe`} />
        <Stat label="Matière consommée" value={metres.toFixed(3)} suffix="ml" tone="blue" icon="═" hint={`${order.nombreBarres} barres prélevées`} />
        <Stat label="Rendement matière" value={`${plan.yieldPct.toFixed(1)}`} suffix="%" tone={plan.yieldPct > 85 ? "green" : "amber"} icon="%" />
        <Stat label="Poids des pièces" value={poids.toFixed(3)} suffix="kg" tone="violet" icon="⚖" hint={`Valeur indicative ${amount(metres * num(article?.prixAchat))} TND`} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Plan de découpe" subtitle={`Optimisation sur barres de ${num(order.longueurBarre)} mm`}>
          <div className="space-y-2">
            {plan.bars.length === 0 ? <Empty>Aucune pièce enregistrée.</Empty> : plan.bars.map((bar, idx) => (
              <div key={idx} className="rounded-lg border border-line p-2">
                <div className="mb-1 flex items-center justify-between text-[10.5px] text-muted">
                  <span className="font-semibold text-ink">Barre {idx + 1}</span>
                  <span>utilisé {bar.used} mm · chute {bar.waste} mm</span>
                </div>
                <div className="flex h-6 w-full overflow-hidden rounded bg-canvas">
                  {bar.pieces.map((piece, pi) => (
                    <div key={pi} title={`${piece.designation} — ${piece.longueur} mm`} className="flex items-center justify-center border-r border-white/60 bg-petrol/80 text-[9px] font-semibold text-white last:border-0" style={{ width: `${(piece.longueur / Math.max(1, num(order.longueurBarre))) * 100}%` }}>
                      {piece.longueur / Math.max(1, num(order.longueurBarre)) > 0.12 ? piece.designation.slice(0, 12) : ""}
                    </div>
                  ))}
                  <div className="bg-accent/25" style={{ width: `${(bar.waste / Math.max(1, num(order.longueurBarre))) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3 text-[11.5px] sm:grid-cols-4">
            <div><div className="text-muted">Barres théoriques</div><div className="font-semibold">{plan.barCount}</div></div>
            <div><div className="text-muted">Métrage utile</div><div className="font-semibold">{(plan.totalUsed / 1000).toFixed(3)} ml</div></div>
            <div><div className="text-muted">Chutes totales</div><div className="font-semibold">{(plan.totalWaste / 1000).toFixed(3)} ml</div></div>
            <div><div className="text-muted">Matière prélevée</div><div className="font-semibold">{metres.toFixed(3)} ml</div></div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="Ordre de fabrication">
            <InfoRow label="Matière première" value={<Link href={`/articles/${order.articleId}`} className="link">{order.articleRef}</Link>} />
            <InfoRow label="Désignation" value={order.articleName ?? "—"} />
            <InfoRow label="Unité" value={article ? UNITE_SHORT[article.unite] : "—"} />
            <InfoRow label="Poids au mètre" value={`${num(article?.poidsParMetre).toFixed(3)} kg`} />
            <InfoRow label="Client" value={order.clientName ?? "usage interne"} />
            <InfoRow label="Opérateur" value={order.operateur ?? "non affecté"} />
            <InfoRow label="Notes" value={order.notes ?? "—"} />
            {order.documentId ? <div className="mt-2"><Link href={`/ventes/${order.documentId}`} className="btn btn-outline btn-sm w-full">Document de vente lié</Link></div> : null}
          </Card>

          <Card title="Déclarer une chute" subtitle="Alimente la zone de chutes">
            <form action={createOffcutAction} className="grid gap-2">
              <input type="hidden" name="articleId" value={order.articleId} />
              <input type="hidden" name="warehouseId" value={chuteWarehouse?.id ?? ""} />
              <input type="hidden" name="cutOrderId" value={order.id} />
              <input type="hidden" name="origine" value={`${order.numero} — reste de barre`} />
              <input type="hidden" name="redirectTo" value={`/production/${order.id}?ok=chute`} />
              <label className="field block"><span className="label">Longueur restante (mm)</span><input type="number" step="1" name="longueur" required className="input input-sm" defaultValue={plan.totalWaste > 0 ? Math.round(plan.totalWaste / Math.max(1, plan.barCount)) : 0} /></label>
              <label className="field block"><span className="label">Largeur (mm, tôles)</span><input type="number" step="1" name="largeur" className="input input-sm" /></label>
              <label className="field block"><span className="label">Quantité</span><input type="number" step="1" min="1" name="quantite" defaultValue={1} className="input input-sm" /></label>
              <button className="btn btn-primary btn-sm">Enregistrer la chute</button>
            </form>
          </Card>
        </div>
      </div>

      <Card className="mt-4" title="Liste des pièces" subtitle="Fiche de découpe détaillée" bodyClassName="">
        <div className="scroll-x">
          <table className="tbl">
            <thead><tr><th>#</th><th>Désignation</th><th className="num">Longueur</th><th className="num">Largeur</th><th className="num">Quantité</th><th className="num">Poids</th></tr></thead>
            <tbody>
              {order.pieces.map((p) => (
                <tr key={p.id}>
                  <td className="text-muted">{p.ordre}</td>
                  <td className="font-medium">{p.designation}</td>
                  <td className="num">{num(p.longueur)} mm</td>
                  <td className="num text-muted">{p.largeur ? `${num(p.largeur)} mm` : "—"}</td>
                  <td className="num font-semibold">{p.quantite}</td>
                  <td className="num">{num(p.poids).toFixed(3)} kg</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {order.pieces.length === 0 ? <div className="p-4"><Empty>Aucune pièce.</Empty></div> : null}
        <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[11.5px] text-muted">
          <span>{totalPieces} pièces · {poids.toFixed(3)} kg</span>
          <span>Rendement cible &gt; 85 % · marge de chute paramétrée {num(settings.cutWasteMargin)} %</span>
        </div>
      </Card>

      {order.statut !== "termine" ? (
        <div className="mt-4"><Alert tone="amber">Le passage en « terminé » consomme {order.nombreBarres} barre(s) de {order.articleRef} du dépôt et génère un mouvement de sortie.</Alert></div>
      ) : (
        <div className="mt-4"><Alert tone="green">Ordre terminé : la matière a été consommée et les chutes peuvent être déclarées.</Alert></div>
      )}

      <div className="mt-4">
        <Progress value={order.statut === "termine" ? 3 : order.statut === "en_cours" ? 2 : 1} max={3} tone={order.statut === "termine" ? "green" : "amber"} />
        <div className="mt-1 flex justify-between text-[10.5px] text-muted"><span>À faire</span><span>En cours</span><span>Terminé</span></div>
      </div>
    </>
  );
}
