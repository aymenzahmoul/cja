import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { Badge, Card, Empty, PageHeader, Stat } from "@/components/ui";
import { createMovementAction } from "@/lib/actions";
import { getArticles, getMovements, getWarehouses } from "@/lib/data";
import { MOVEMENT_TYPES, UNITE_SHORT, amount, fmtDate, num, qty, todayISO } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function MovementsPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {  await requirePermission("stock");

  const sp = await searchParams;
  const [movements, arts, whs] = await Promise.all([getMovements(80), getArticles(), getWarehouses()]);
  const entries = movements.filter((m) => num(m.movement.quantite) > 0);
  const exits = movements.filter((m) => num(m.movement.quantite) < 0);

  return (
    <>
      <PageHeader eyebrow="Stock" title="Mouvements de stock" subtitle="Entrées fournisseurs, sorties de vente, transferts entre dépôts et ajustements d'inventaire avec motif.">
        <Link href="/stock" className="btn btn-outline">Niveaux de stock</Link>
        <Link href="/stock/inventaire" className="btn btn-primary">Inventaire</Link>
      </PageHeader>

      {sp.ok ? <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">Mouvement enregistré et stock mis à jour.</div> : null}
      {sp.err ? <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">Veuillez vérifier l&apos;article, le dépôt et la quantité.</div> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total entrées" value={qty(entries.reduce((s, m) => s + num(m.movement.quantite), 0))} tone="green" icon="↓" />
        <Stat label="Total sorties" value={qty(Math.abs(exits.reduce((s, m) => s + num(m.movement.quantite), 0)))} tone="red" icon="↑" />
        <Stat label="Mouvements affichés" value={String(movements.length)} tone="blue" icon="⇄" />
        <Stat label="Valeur des entrées" value={amount(entries.reduce((s, m) => s + num(m.movement.quantite) * num(m.movement.prixUnitaire), 0))} suffix="TND" tone="violet" icon="₮" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title="Saisir un mouvement" subtitle="Entrée, sortie, transfert ou ajustement" className="xl:col-span-1">
          <form action={createMovementAction} className="grid gap-3">
            <label className="field block">
              <span className="label">Type de mouvement</span>
              <select name="type" className="input" defaultValue="entree">
                {Object.entries(MOVEMENT_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="field block">
              <span className="label">Article</span>
              <select name="articleId" className="input" required>
                <option value="">— Sélectionner —</option>
                {arts.map((a) => <option key={a.id} value={a.id}>{a.reference} · {a.designation}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="field block">
                <span className="label">Dépôt source</span>
                <select name="warehouseId" className="input" required>
                  {whs.map((w) => <option key={w.id} value={w.id}>{w.nom}</option>)}
                </select>
              </label>
              <label className="field block">
                <span className="label">Dépôt destination</span>
                <select name="warehouseDestId" className="input">
                  <option value="">— (transferts) —</option>
                  {whs.map((w) => <option key={w.id} value={w.id}>{w.nom}</option>)}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="field block">
                <span className="label">Quantité</span>
                <input type="number" step="0.001" min="0" name="quantite" className="input" required placeholder="0.000" />
              </label>
              <label className="field block">
                <span className="label">Prix unitaire (TND)</span>
                <input type="number" step="0.001" min="0" name="prixUnitaire" className="input" defaultValue="0.000" />
              </label>
            </div>
            <label className="field block">
              <span className="label">Date</span>
              <input type="date" name="date" defaultValue={todayISO()} className="input" />
            </label>
            <label className="field block">
              <span className="label">Motif</span>
              <input name="motif" className="input" placeholder="Réception fournisseur, casse, retour chantier…" />
            </label>
            <button className="btn btn-primary w-full" type="submit">Enregistrer le mouvement</button>
            <p className="text-[10.5px] leading-snug text-muted">
              Les transferts génèrent deux écritures (sortie source / entrée destination). Les ajustements acceptent une quantité positive ou négative.
            </p>
          </form>
        </Card>

        <Card className="xl:col-span-2" title="Journal des mouvements" subtitle="80 derniers mouvements, tous dépôts" bodyClassName="">
          <div className="scroll-x">
            <table className="tbl">
              <thead>
                <tr><th>Date</th><th>Type</th><th>Article</th><th>Dépôt</th><th className="num">Quantité</th><th className="num">PU</th><th>Motif / pièce</th></tr>
              </thead>
              <tbody>
                {movements.map((m) => (
                  <tr key={m.movement.id}>
                    <td className="whitespace-nowrap">{fmtDate(m.movement.date)}</td>
                    <td><Badge tone={m.movement.type === "entree" ? "green" : m.movement.type === "sortie" ? "red" : m.movement.type === "transfert" ? "blue" : "amber"}>{MOVEMENT_TYPES[m.movement.type] ?? m.movement.type}</Badge></td>
                    <td>
                      <div className="font-semibold">{m.reference}</div>
                      <div className="max-w-[200px] truncate text-[11px] text-muted">{m.designation}</div>
                    </td>
                    <td className="text-[11.5px]">{m.warehouse}</td>
                    <td className={`num font-semibold ${num(m.movement.quantite) < 0 ? "text-red-600" : "text-emerald-700"}`}>
                      {num(m.movement.quantite) > 0 ? "+" : ""}{qty(m.movement.quantite)} <span className="text-[10px] font-normal text-muted">{UNITE_SHORT[m.unite ?? ""] ?? ""}</span>
                    </td>
                    <td className="num">{amount(m.movement.prixUnitaire)}</td>
                    <td className="max-w-[220px]">
                      <div className="truncate text-[11.5px]">{m.movement.motif ?? "—"}</div>
                      <div className="mono text-[10.5px] text-muted">{m.movement.documentRef ?? "manuel"}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {movements.length === 0 ? <div className="p-4"><Empty>Aucun mouvement enregistré.</Empty></div> : null}
        </Card>
      </div>
    </>
  );
}
