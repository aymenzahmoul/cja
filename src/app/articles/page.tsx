import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { Badge, Card, Empty, PageHeader, Stat } from "@/components/ui";
import { ProductImage } from "@/components/product-image";
import { getArticles, getStockOverview } from "@/lib/data";
import { barsEquivalent, orderedSeries, serieInfo } from "@/lib/catalogue";
import { existingPublicFiles } from "@/lib/brand-assets";
import { UNITE_SHORT, amount, num, qty } from "@/lib/format";

export const dynamic = "force-dynamic";

const keyOf = (serie: string | null) => (serie && serie.trim() ? serie.trim() : "—");

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<{ serie?: string; q?: string }> }) {
  await requirePermission("produits");
  const sp = await searchParams;
  const [arts, stockData] = await Promise.all([getArticles(), getStockOverview()]);
  const stockMap = new Map(stockData.rows.map((r) => [r.articleId, r]));
  const series = orderedSeries(arts.map((a) => a.serie));
  const images = existingPublicFiles(series.map((s) => s.image));
  const active = sp.serie ?? "";
  const q = (sp.q ?? "").trim().toLowerCase();
  const filtered = arts.filter(
    (a) =>
      (!active || keyOf(a.serie) === active) &&
      (!q || [a.reference, a.designation, a.dimension, a.marque, a.codeBarres].filter(Boolean).join(" ").toLowerCase().includes(q)),
  );
  const valeurStock = stockData.rows.reduce((s, r) => s + r.valeur, 0);
  const alertes = stockData.rows.filter((r) => r.total <= r.seuilMin);
  const activeInfo = active ? serieInfo(active) : null;

  return (
    <>
      <PageHeader
        eyebrow="Catalogue"
        title="Produits par série"
        subtitle="Profilés séries 67, 40 et 45, profilés standards, accessoires, joints, vitrages, volets et moteurs — prix par niveau de client et stock disponible."
      >
        <Link href="/stock" className="btn btn-outline">État du stock</Link>
        <Link href={`/articles/nouveau${active ? `?serie=${encodeURIComponent(active)}` : ""}`} className="btn btn-primary">
          + Ajouter un article
        </Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Références" value={String(arts.length)} hint={`${series.length} séries`} tone="teal" icon="◆" />
        <Stat label="Valeur du stock (achat)" value={amount(valeurStock)} suffix="TND" tone="blue" icon="▦" />
        <Stat label="Articles sous le seuil" value={String(alertes.length)} tone={alertes.length ? "red" : "green"} icon="!" hint="À réapprovisionner" />
        <Stat
          label="Avec photo"
          value={String(arts.filter((a) => a.imageUrl).length)}
          hint="Les autres affichent un schéma"
          tone="violet"
          icon="▣"
        />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {series.map((s) => {
          const list = arts.filter((a) => keyOf(a.serie) === s.key);
          const value = list.reduce((sum, a) => sum + (stockMap.get(a.id)?.valeur ?? 0), 0);
          const low = list.filter((a) => (stockMap.get(a.id)?.total ?? 0) <= num(a.seuilMin)).length;
          const selected = active === s.key;
          return (
            <Link
              key={s.key}
              href={selected ? "/articles" : `/articles?serie=${encodeURIComponent(s.key)}`}
              className={`card block overflow-hidden transition hover:-translate-y-0.5 ${selected ? "ring-2 ring-petrol" : ""}`}
            >
              <div className="relative h-24" style={{ background: `linear-gradient(135deg, ${s.tone} 0%, ${s.tone}aa 100%)` }}>
                {s.image && images.has(s.image) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.image} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
                <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between gap-2 text-white">
                  <span className="text-[15px] font-bold leading-tight">{s.label}</span>
                  <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold backdrop-blur">{list.length} réf.</span>
                </div>
              </div>
              <div className="px-3 py-2">
                <div className="truncate text-[11.5px] text-muted">{s.usage}</div>
                <div className="mt-1 flex items-center justify-between text-[11px]">
                  <span className="font-semibold">{amount(value)} TND</span>
                  {low ? <Badge tone="red">{low} sous seuil</Badge> : <Badge tone="green">Stock OK</Badge>}
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <Card
        className="mt-4"
        title={activeInfo ? `${activeInfo.label} — ${filtered.length} référence(s)` : `Toutes les références — ${filtered.length}`}
        subtitle={activeInfo ? activeInfo.usage : "Cliquez sur une série pour filtrer · prix en dinars tunisiens (3 décimales)"}
        action={
          <form className="flex items-center gap-2" action="/articles">
            {active ? <input type="hidden" name="serie" value={active} /> : null}
            <input name="q" defaultValue={sp.q ?? ""} className="input input-sm w-48" placeholder="Référence, désignation…" />
            <button className="btn btn-outline btn-sm">Rechercher</button>
            {active || q ? <Link href="/articles" className="btn btn-ghost btn-sm">Tout afficher</Link> : null}
          </form>
        }
        bodyClassName=""
      >
        <div className="scroll-x">
          <table className="tbl">
            <thead>
              <tr>
                <th></th>
                <th>Référence</th>
                <th>Désignation</th>
                <th>Série</th>
                <th className="num">Achat</th>
                <th className="num">Gros</th>
                <th className="num">Demi-gros</th>
                <th className="num">Détail</th>
                <th className="num">Stock</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => {
                const st = stockMap.get(a.id);
                const total = st?.total ?? 0;
                const low = total <= num(a.seuilMin);
                const bars = a.famille === "profil" && a.unite === "ml" ? barsEquivalent(total, num(a.longueurStandard)) : null;
                return (
                  <tr key={a.id}>
                    <td className="w-[52px]">
                      <Link href={`/articles/${a.id}`}><ProductImage article={a} size={40} /></Link>
                    </td>
                    <td><Link href={`/articles/${a.id}`} className="link mono">{a.reference}</Link></td>
                    <td className="max-w-[280px]">
                      <Link href={`/articles/${a.id}`} className="font-medium hover:text-petrol">{a.designation}</Link>
                      <div className="text-[11px] text-muted">
                        {a.dimension ?? "—"}
                        {a.marque ? ` · ${a.marque}` : ""}
                      </div>
                    </td>
                    <td><Badge tone="teal">{serieInfo(a.serie).label}</Badge></td>
                    <td className="num text-muted">{amount(a.prixAchat)}</td>
                    <td className="num">{amount(a.prixGros)}</td>
                    <td className="num">{amount(a.prixDemiGros)}</td>
                    <td className="num font-semibold">{amount(a.prixDetail)}</td>
                    <td className={`num font-semibold ${low ? "text-red-600" : ""}`}>
                      {qty(total)} <span className="text-[10px] font-normal text-muted">{UNITE_SHORT[a.unite] ?? a.unite}</span>
                      <div className="text-[10px] font-normal text-muted">
                        {bars !== null ? `≈ ${bars} barre(s) · ` : ""}seuil {qty(a.seuilMin)}
                      </div>
                    </td>
                    <td className="text-right"><Link href={`/articles/${a.id}`} className="btn btn-outline btn-sm">Ouvrir</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 ? (
          <div className="p-4">
            <Empty title="Aucun article" action={<Link href="/articles/nouveau" className="btn btn-primary btn-sm">+ Ajouter un article</Link>}>
              Aucune référence ne correspond. Ajoutez votre premier article en quelques secondes.
            </Empty>
          </div>
        ) : null}
      </Card>
    </>
  );
}
