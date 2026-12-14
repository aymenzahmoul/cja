import { ProductImage } from "@/components/product-image";
import { serieInfo } from "@/lib/catalogue";
import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, Empty, InfoRow, PageHeader, Stat, StatusBadge } from "@/components/ui";
import { ArticleForm } from "@/components/forms";
import { getArticleMovements, getArticles, getPriceHistory, getStockOverview } from "@/lib/data";
import { FAMILLES, MOVEMENT_TYPES, NIVEAUX, UNITE_SHORT, amount, fmtDate, num, qty } from "@/lib/format";
import { db } from "@/db";
import { articles as articlesTable } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function ArticleDetailPage({ params }: { params: Promise<{ id: string }> }) {  await requirePermission("produits");

  const { id } = await params;
  const articleId = Number(id);
  const rows = await db.select().from(articlesTable).where(eq(articlesTable.id, articleId)).limit(1);
  const article = rows[0];
  if (!article) notFound();
  const [stockData, history, movements] = await Promise.all([
    getStockOverview(),
    getPriceHistory(articleId),
    getArticleMovements(articleId),
  ]);
  const stockRow = stockData.rows.find((r) => r.articleId === articleId);
  const prixAchat = num(article.prixAchat);
  const marge = (prix: number) => (prix > 0 ? ((prix - prixAchat) / prix) * 100 : 0);
  const niveaux = [
    { key: "gros", prix: num(article.prixGros) },
    { key: "demi_gros", prix: num(article.prixDemiGros) },
    { key: "detail", prix: num(article.prixDetail) },
  ];

  return (
    <>
      <PageHeader eyebrow={`Article ${article.reference}`} title={article.designation} subtitle={`${FAMILLES[article.famille] ?? article.famille} · ${article.dimension ?? "sans dimension"} · vendu au ${UNITE_SHORT[article.unite] ?? article.unite}`}>
        <Link href="/articles" className="btn btn-outline">Catalogue</Link>
        <Link href={`/ventes/nouveau?type=devis&articleId=${article.id}`} className="btn btn-primary">Vendre cet article</Link>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-4 rounded-xl border border-line bg-white p-3">
        <ProductImage article={article} size={96} />
        <div className="min-w-0 text-[12px]">
          <div className="eyebrow">{serieInfo(article.serie).label}</div>
          <div className="mono text-[18px] font-semibold">{article.reference}</div>
          <div className="text-muted">
            {serieInfo(article.serie).usage}
            {article.marque ? ` · ${article.marque}` : ""}
          </div>
          <div className="mt-0.5 text-[10.5px] text-muted">
            {article.imageUrl ? "Photo du produit" : "Schéma indicatif — ajoutez une photo dans « Modifier l'article »."}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Stock total" value={qty(stockRow?.total ?? 0)} suffix={UNITE_SHORT[article.unite]} tone={(stockRow?.total ?? 0) <= num(article.seuilMin) ? "red" : "green"} icon="▦" hint={`Seuil minimum ${qty(article.seuilMin)}`} />
        <Stat label="Valeur du stock" value={amount(stockRow?.valeur ?? 0)} suffix="TND" tone="blue" icon="=" />
        <Stat label="Prix demi-gros" value={amount(article.prixDemiGros)} suffix="TND" tone="teal" icon="₮" hint={`Marge ${marge(num(article.prixDemiGros)).toFixed(1)} %`} />
        <Stat label="Poids au mètre" value={num(article.poidsParMetre).toFixed(3)} suffix="kg" tone="violet" icon="⚖" hint={`Longueur standard ${num(article.longueurStandard)} mm`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Grille tarifaire" subtitle="Prix de vente par catégorie de client" bodyClassName="">
          <table className="tbl">
            <thead>
              <tr><th>Niveau</th><th className="num">Prix TND</th><th className="num">Marge</th></tr>
            </thead>
            <tbody>
              <tr>
                <td className="text-muted">Prix d&apos;achat</td>
                <td className="num">{amount(prixAchat)}</td>
                <td className="num text-muted">—</td>
              </tr>
              {niveaux.map((n) => (
                <tr key={n.key}>
                  <td className="font-medium">{NIVEAUX[n.key]}</td>
                  <td className="num font-semibold">{amount(n.prix)}</td>
                  <td className={`num ${marge(n.prix) < 15 ? "text-amber-700" : "text-emerald-700"}`}>{marge(n.prix).toFixed(1)} %</td>
                </tr>
              ))}
              <tr>
                <td className="text-muted">TVA applicable</td>
                <td className="num">{amount(article.tva)} %</td>
                <td className="num text-muted">—</td>
              </tr>
            </tbody>
          </table>
          <div className="border-t border-line p-4">
            <InfoRow label="Référence" value={<span className="mono">{article.reference}</span>} />
            <InfoRow label="Emplacement" value={article.emplacement ?? "—"} />
            <InfoRow label="Statut" value={article.actif ? <Badge tone="green">Actif</Badge> : <Badge tone="red">Inactif</Badge>} />
            <InfoRow label="Notes" value={article.notes ?? "—"} />
          </div>
        </Card>

        <Card title="Stock par dépôt" subtitle="Quantités disponibles" bodyClassName="">
          <table className="tbl">
            <thead><tr><th>Dépôt</th><th className="num">Quantité</th></tr></thead>
            <tbody>
              {stockRow?.warehouses.map((w) => (
                <tr key={w.id}>
                  <td>{w.nom} <span className="mono text-[10.5px] text-muted">{w.code}</span></td>
                  <td className="num font-semibold">{qty(w.quantite)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-line p-4">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">Derniers mouvements</div>
            {movements.length === 0 ? <Empty>Aucun mouvement.</Empty> : (
              <ul className="space-y-1.5">
                {movements.slice(0, 6).map((m) => (
                  <li key={m.movement.id} className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="min-w-0 truncate">
                      <span className="font-medium">{MOVEMENT_TYPES[m.movement.type] ?? m.movement.type}</span>
                      <span className="text-muted"> · {m.warehouse}</span>
                    </span>
                    <span className={`whitespace-nowrap font-semibold ${num(m.movement.quantite) < 0 ? "text-red-600" : "text-emerald-700"}`}>
                      {num(m.movement.quantite) > 0 ? "+" : ""}{qty(m.movement.quantite)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card title="Historique des prix" subtitle="Traçabilité des révisions tarifaires" bodyClassName="">
          {history.length === 0 ? (
            <div className="p-4"><Empty>Aucun changement de prix enregistré.</Empty></div>
          ) : (
            <ul className="divide-y divide-line">
              {history.map((h) => (
                <li key={h.id} className="px-4 py-2.5 text-[12px]">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="blue">{NIVEAUX[h.niveau] ?? h.niveau}</Badge>
                    <span className="font-semibold">
                      {amount(h.ancienPrix)} → <span className="text-petrol">{amount(h.nouveauPrix)}</span>
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-[10.5px] text-muted">
                    <span>{h.motif}</span>
                    <span>{fmtDate(String(h.createdAt))}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-line p-4 text-[11px] text-muted">
            Les prix appliqués aux documents existants restent figés. Toute nouvelle ligne utilise la grille en vigueur.
          </div>
        </Card>
      </div>

      <Card className="mt-4" title="Mouvements de stock détaillés" subtitle="20 derniers mouvements" bodyClassName="">
        <div className="scroll-x">
          <table className="tbl">
            <thead>
              <tr><th>Date</th><th>Type</th><th>Dépôt</th><th className="num">Quantité</th><th className="num">PU</th><th>Motif</th><th>Réf.</th></tr>
            </thead>
            <tbody>
              {movements.map((m) => (
                <tr key={m.movement.id}>
                  <td>{fmtDate(m.movement.date)}</td>
                  <td><Badge tone={num(m.movement.quantite) < 0 ? "red" : "green"}>{MOVEMENT_TYPES[m.movement.type] ?? m.movement.type}</Badge></td>
                  <td>{m.warehouse}</td>
                  <td className={`num font-semibold ${num(m.movement.quantite) < 0 ? "text-red-600" : "text-emerald-700"}`}>{qty(m.movement.quantite)}</td>
                  <td className="num">{amount(m.movement.prixUnitaire)}</td>
                  <td className="text-muted">{m.movement.motif}</td>
                  <td className="mono text-[11px]">{m.movement.documentRef ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {movements.length === 0 ? <div className="p-4"><Empty>Aucun mouvement pour cet article.</Empty></div> : null}
      </Card>

      <details className="card mt-4">
        <summary className="card-head cursor-pointer list-none">
          <div>
            <h2 className="card-title">Modifier l&apos;article</h2>
            <p className="mt-0.5 text-[12px] text-muted">Un motif est conservé dans l&apos;historique si un prix change.</p>
          </div>
          <span className="btn btn-outline btn-sm">Éditer</span>
        </summary>
        <div className="card-body border-t border-line"><ArticleForm article={article} /></div>
      </details>
    </>
  );
}
