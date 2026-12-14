import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { Badge, Card, Empty, PageHeader, Stat, StatusBadge } from "@/components/ui";
import { ProductImage } from "@/components/product-image";
import { WarehouseForm } from "@/components/forms";
import { getOffcuts, getStockAlerts, getStockOverview } from "@/lib/data";
import { setOffcutStatusAction } from "@/lib/actions";
import { barsEquivalent, orderedSeries, serieInfo } from "@/lib/catalogue";
import { UNITE_SHORT, WAREHOUSE_TYPES, amount, fmtDate, num, qty } from "@/lib/format";

export const dynamic = "force-dynamic";

const keyOf = (serie: string | null) => (serie && serie.trim() ? serie.trim() : "—");

export default async function StockPage({
  searchParams,
}: {
  searchParams: Promise<{ depot?: string; serie?: string; etat?: string; q?: string; ok?: string }>;
}) {
  await requirePermission("stock");
  const sp = await searchParams;
  const [stockData, alerts, chutes] = await Promise.all([getStockOverview(), getStockAlerts(), getOffcuts()]);
  const depot = sp.depot ? Number(sp.depot) : null;
  const serie = sp.serie ?? "";
  const etat = sp.etat ?? "";
  const q = (sp.q ?? "").trim().toLowerCase();
  const series = orderedSeries(stockData.rows.map((r) => r.serie));

  const rows = stockData.rows.filter(
    (r) =>
      (!serie || keyOf(r.serie) === serie) &&
      (!q || `${r.reference} ${r.designation}`.toLowerCase().includes(q)) &&
      (etat !== "alerte" || r.total <= r.seuilMin),
  );
  // Dépôts affichés : celui choisi, sinon uniquement ceux qui contiennent du stock.
  const shownWarehouses = stockData.warehouses.filter((w) =>
    depot ? w.id === depot : rows.some((r) => (r.warehouses.find((x) => x.id === w.id)?.quantite ?? 0) !== 0),
  );
  const shownIds = new Set(shownWarehouses.map((w) => w.id));
  const valeur = stockData.rows.reduce((s, r) => s + r.valeur, 0);
  const chutesDispo = chutes.filter((c) => c.offcut.statut === "disponible");
  const chutesMl = chutesDispo.reduce((s, c) => s + (num(c.offcut.longueur) / 1000) * c.offcut.quantite, 0);

  const href = (changes: Record<string, string>) => {
    const params = new URLSearchParams();
    const merged: Record<string, string> = { depot: sp.depot ?? "", serie, etat, q: sp.q ?? "", ...changes };
    for (const [key, value] of Object.entries(merged)) if (value) params.set(key, value);
    const query = params.toString();
    return query ? `/stock?${query}` : "/stock";
  };
  const chip = (active: boolean) =>
    `rounded-md border px-2.5 py-1.5 text-[12px] font-semibold transition ${
      active ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:border-petrol hover:text-petrol"
    }`;

  return (
    <>
      <PageHeader
        eyebrow="Stock"
        title="État du stock par série"
        subtitle="Quantités par dépôt, équivalent en barres pour les profilés, seuils d'alerte et propositions de réapprovisionnement."
      >
        <Link href="/stock/mouvements" className="btn btn-outline">Mouvement</Link>
        <Link href="/stock/inventaire" className="btn btn-outline">Inventaire</Link>
        <Link href={`/articles/nouveau${serie ? `?serie=${encodeURIComponent(serie)}` : ""}`} className="btn btn-primary">
          + Ajouter un article
        </Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Valeur du stock" value={amount(valeur)} suffix="TND" tone="blue" icon="▦" hint="Valorisé au prix d'achat" />
        <Stat label="Références en alerte" value={String(alerts.length)} tone={alerts.length ? "red" : "green"} icon="!" hint="Au seuil ou en rupture" />
        <Stat label="Références en stock" value={String(stockData.rows.filter((r) => r.total > 0).length)} tone="teal" icon="◆" hint={`${stockData.rows.length} au catalogue`} />
        <Stat label="Chutes réutilisables" value={qty(chutesMl)} suffix="ml" tone="violet" icon="↻" hint={`${chutesDispo.reduce((s, c) => s + c.offcut.quantite, 0)} pièce(s)`} />
      </div>

      <div className="no-print mt-4 space-y-2 rounded-xl border border-line bg-white p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="eyebrow mr-1 w-14">Série</span>
          <Link href={href({ serie: "" })} className={chip(!serie)}>Toutes</Link>
          {series.map((s) => (
            <Link key={s.key} href={href({ serie: s.key })} className={chip(serie === s.key)}>
              {s.label}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="eyebrow mr-1 w-14">Dépôt</span>
          <Link href={href({ depot: "" })} className={chip(!depot)}>Tous</Link>
          {stockData.warehouses.map((w) => (
            <Link key={w.id} href={href({ depot: String(w.id) })} className={chip(depot === w.id)}>
              {w.nom}
            </Link>
          ))}
          <span className="mx-2 h-4 w-px bg-line" />
          <Link href={href({ etat: etat === "alerte" ? "" : "alerte" })} className={chip(etat === "alerte")}>
            En alerte ({alerts.length})
          </Link>
          <form action="/stock" className="ml-auto flex items-center gap-2">
            {sp.depot ? <input type="hidden" name="depot" value={sp.depot} /> : null}
            {serie ? <input type="hidden" name="serie" value={serie} /> : null}
            {etat ? <input type="hidden" name="etat" value={etat} /> : null}
            <input name="q" defaultValue={sp.q ?? ""} className="input input-sm w-44" placeholder="Référence, désignation…" />
            <button className="btn btn-outline btn-sm">Rechercher</button>
          </form>
        </div>
      </div>

      <Card
        className="mt-3"
        title={`${serie ? serieInfo(serie).label : "Toutes les séries"} — ${rows.length} référence(s)`}
        subtitle="Quantités en unité de vente (ml, m², pièces)"
        bodyClassName=""
      >
        <div className="scroll-x">
          <table className="tbl">
            <thead>
              <tr>
                <th></th>
                <th>Référence</th>
                <th>Désignation</th>
                {serie ? null : <th>Série</th>}
                {shownWarehouses.map((w) => (
                  <th key={w.id} className="num">{w.nom}</th>
                ))}
                <th className="num">Total</th>
                <th className="num">Seuil</th>
                <th className="num">Valeur TND</th>
                <th>État</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const low = r.total <= r.seuilMin;
                const bars = r.famille === "profil" && r.unite === "ml" ? barsEquivalent(r.total, r.longueurStandard) : null;
                return (
                  <tr key={r.articleId}>
                    <td className="w-[52px]">
                      <Link href={`/articles/${r.articleId}`}><ProductImage article={r} size={40} /></Link>
                    </td>
                    <td><Link href={`/articles/${r.articleId}`} className="link mono">{r.reference}</Link></td>
                    <td className="max-w-[230px] truncate">{r.designation}</td>
                    {serie ? null : <td className="whitespace-nowrap text-[11.5px] text-muted">{serieInfo(r.serie).label}</td>}
                    {r.warehouses
                      .filter((w) => shownIds.has(w.id))
                      .map((w) => (
                        <td key={w.id} className="num">{w.quantite ? qty(w.quantite) : "—"}</td>
                      ))}
                    <td className={`num font-semibold ${low ? "text-red-600" : ""}`}>
                      {qty(r.total)} <span className="text-[10px] font-normal text-muted">{UNITE_SHORT[r.unite] ?? r.unite}</span>
                      {bars !== null ? <div className="text-[10px] font-normal text-muted">≈ {bars} barre(s)</div> : null}
                    </td>
                    <td className="num text-muted">{qty(r.seuilMin)}</td>
                    <td className="num">{amount(r.valeur)}</td>
                    <td>
                      {r.total <= 0 ? <Badge tone="red">Rupture</Badge> : low ? <Badge tone="amber">Sous seuil</Badge> : <Badge tone="green">Disponible</Badge>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {rows.length === 0 ? (
          <div className="p-4">
            <Empty title="Aucun article en stock" action={<Link href="/articles/nouveau" className="btn btn-primary btn-sm">+ Ajouter un article</Link>}>
              Ajoutez un article avec sa quantité : il apparaît ici immédiatement.
            </Empty>
          </div>
        ) : null}
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="À réapprovisionner" subtitle="Quantité suggérée = 2 × seuil − stock" bodyClassName="">
          {alerts.length === 0 ? (
            <div className="p-4"><Empty>Tous les stocks sont au-dessus des seuils.</Empty></div>
          ) : (
            <table className="tbl">
              <thead>
                <tr><th></th><th>Référence</th><th className="num">Stock</th><th className="num">Seuil</th><th className="num">À commander</th><th className="num">Coût estimé</th></tr>
              </thead>
              <tbody>
                {alerts.map((a) => (
                  <tr key={a.articleId}>
                    <td className="w-[44px]"><ProductImage article={a} size={34} /></td>
                    <td>
                      <div className="mono font-semibold">{a.reference}</div>
                      <div className="max-w-[200px] truncate text-[11px] text-muted">{a.designation}</div>
                    </td>
                    <td className="num text-red-600">{qty(a.total)}</td>
                    <td className="num text-muted">{qty(a.seuilMin)}</td>
                    <td className="num font-semibold text-petrol">+{qty(a.suggestion)}</td>
                    <td className="num">{amount(a.suggestion * a.prixAchat)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="border-t border-line px-4 py-2.5">
            <Link href="/achats/nouveau?type=commande_fournisseur" className="btn btn-outline btn-sm w-full">Créer une commande fournisseur</Link>
          </div>
        </Card>

        <Card title="Chutes & coupes réutilisables" subtitle="Longueurs restantes issues de l'atelier" bodyClassName="">
          {chutes.length === 0 ? (
            <div className="p-4"><Empty>Aucune chute enregistrée.</Empty></div>
          ) : (
            <div className="scroll-x">
              <table className="tbl">
                <thead><tr><th>Article</th><th className="num">Longueur</th><th className="num">Qté</th><th>Origine</th><th>Statut</th><th></th></tr></thead>
                <tbody>
                  {chutes.map((c) => (
                    <tr key={c.offcut.id}>
                      <td>
                        <div className="mono font-semibold">{c.reference}</div>
                        <div className="max-w-[170px] truncate text-[11px] text-muted">{c.designation}</div>
                      </td>
                      <td className="num">{num(c.offcut.longueur)} mm</td>
                      <td className="num">{c.offcut.quantite}</td>
                      <td className="max-w-[150px] truncate text-[11px] text-muted">
                        {c.offcut.origine ?? "—"}
                        <div>{fmtDate(String(c.offcut.createdAt))}</div>
                      </td>
                      <td><StatusBadge statut={c.offcut.statut} /></td>
                      <td className="text-right">
                        <div className="flex justify-end gap-1">
                          {c.offcut.statut !== "reutilisee" ? (
                            <form action={setOffcutStatusAction}>
                              <input type="hidden" name="id" value={c.offcut.id} />
                              <input type="hidden" name="statut" value="reutilisee" />
                              <button className="btn btn-outline btn-sm">Réutiliser</button>
                            </form>
                          ) : null}
                          {c.offcut.statut !== "declassee" ? (
                            <form action={setOffcutStatusAction}>
                              <input type="hidden" name="id" value={c.offcut.id} />
                              <input type="hidden" name="statut" value="declassee" />
                              <button className="btn btn-ghost btn-sm">Déclasser</button>
                            </form>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Dépôts" subtitle="Lieux de stockage">
          <ul className="divide-y divide-line">
            {stockData.warehouses.map((w) => (
              <li key={w.id} className="flex items-center justify-between gap-2 py-2 text-[12.5px]">
                <div>
                  <div className="font-semibold">{w.nom}</div>
                  <div className="text-[11px] text-muted">{WAREHOUSE_TYPES[w.type] ?? w.type} · {w.adresse ?? "—"}</div>
                </div>
                <span className="mono text-[11px] text-muted">{w.code}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Ajouter un dépôt" subtitle="Nouvel emplacement de stockage">
          <WarehouseForm />
        </Card>
      </div>
    </>
  );
}
