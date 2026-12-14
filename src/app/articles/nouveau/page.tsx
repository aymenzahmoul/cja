import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { Alert, Card, Empty, PageHeader } from "@/components/ui";
import { ProductImage } from "@/components/product-image";
import { QuickArticleForm } from "@/components/quick-article-form";
import { getArticles, getStockOverview, getWarehouses } from "@/lib/data";
import { serieInfo } from "@/lib/catalogue";
import { UNITE_SHORT, amount, qty } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function NewArticlePage({
  searchParams,
}: {
  searchParams: Promise<{ serie?: string; ok?: string; err?: string; ref?: string }>;
}) {
  await requirePermission("produits");
  const sp = await searchParams;
  const [arts, warehouses, stockData] = await Promise.all([getArticles(), getWarehouses(), getStockOverview()]);
  const stockMap = new Map(stockData.rows.map((r) => [r.articleId, r.total]));
  const recent = [...arts].sort((x, y) => y.id - x.id).slice(0, 6);
  const added = sp.ok && sp.ref ? arts.find((x) => x.reference === sp.ref) : null;

  return (
    <>
      <PageHeader
        eyebrow="Stock · ajout rapide"
        title="Ajouter un article au stock"
        subtitle="Série, référence, désignation, prix et quantité : c'est tout. La référence suivante de la série et les tarifs sont proposés automatiquement."
      >
        <Link href="/stock" className="btn btn-outline">Voir le stock</Link>
        <Link href="/articles" className="btn btn-outline">Catalogue</Link>
      </PageHeader>

      {added ? (
        <div className="mb-3">
          <Alert tone="green" title={`${added.reference} ajouté au stock`}>
            {added.designation} — {qty(stockMap.get(added.id) ?? 0)} {UNITE_SHORT[added.unite] ?? added.unite} en stock.{" "}
            <Link href={`/articles/${added.id}`} className="font-semibold underline">Ouvrir la fiche</Link> ou ajoutez l&apos;article suivant ci-dessous.
          </Alert>
        </div>
      ) : null}
      {sp.err ? (
        <div className="mb-3">
          <Alert tone="red">
            {sp.err === "doublon"
              ? `La référence ${sp.ref ?? ""} existe déjà : choisissez une autre référence.`
              : "Renseignez au minimum la référence, la désignation et le prix de vente."}
          </Alert>
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card title="Nouvel article" subtitle="Les champs marqués * sont obligatoires">
          <QuickArticleForm
            key={`${sp.ref ?? ""}-${arts.length}`}
            existingRefs={arts.map((x) => x.reference)}
            warehouses={warehouses.map((w) => ({ id: w.id, nom: w.nom }))}
            defaultSerie={sp.serie}
          />
        </Card>

        <Card title="Derniers articles ajoutés" subtitle="Les plus récents en premier" bodyClassName="">
          {recent.length === 0 ? (
            <div className="p-4"><Empty>Aucun article pour le moment.</Empty></div>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((x) => (
                <li key={x.id} className="flex items-center gap-3 px-4 py-2.5">
                  <ProductImage article={x} size={44} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/articles/${x.id}`} className="link mono text-[12px]">{x.reference}</Link>
                    <div className="truncate text-[11.5px]">{x.designation}</div>
                    <div className="text-[10.5px] text-muted">{serieInfo(x.serie).label}</div>
                  </div>
                  <div className="text-right text-[11.5px]">
                    <div className="font-semibold">{qty(stockMap.get(x.id) ?? 0)} {UNITE_SHORT[x.unite] ?? x.unite}</div>
                    <div className="text-muted">{amount(x.prixDetail)} TND</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
