import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { Alert, Badge, Card, Empty, PageHeader, StatusBadge, Tabs } from "@/components/ui";
import { createInventorySessionAction, saveInventoryCountsAction, validateInventoryAction } from "@/lib/actions";
import { getInventoryLines, getInventorySessions, getWarehouses } from "@/lib/data";
import { fmtDate, num, qty, todayISO } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ session?: string; ok?: string }> }) {  await requirePermission("stock");

  const sp = await searchParams;
  const [sessions, whs] = await Promise.all([getInventorySessions(), getWarehouses()]);
  const currentId = sp.session ? Number(sp.session) : sessions[0]?.session.id;
  const current = sessions.find((s) => s.session.id === currentId) ?? sessions[0] ?? null;
  const lines = current ? await getInventoryLines(current.session.id) : [];
  const ecarts = lines.filter((l) => Math.abs(num(l.line.ecart)) > 0.0005);
  const nbComptes = lines.filter((l) => Math.abs(num(l.line.ecart)) < 0.0005).length;

  return (
    <>
      <PageHeader eyebrow="Stock" title="Inventaire physique" subtitle="Comptage par dépôt, constatation des écarts et validation — les ajustements sont écrits dans le journal de stock.">
        <Link href="/stock" className="btn btn-outline">Niveaux de stock</Link>
        <Link href="/stock/mouvements" className="btn btn-primary">Mouvements</Link>
      </PageHeader>

      {sp.ok ? <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">Inventaire mis à jour.</div> : null}

      <div className="grid gap-4 xl:grid-cols-4">
        <Card title="Nouvel inventaire" subtitle="Génère les lignes depuis le stock théorique">
          <form action={createInventorySessionAction} className="grid gap-3">
            <label className="field block">
              <span className="label">Dépôt</span>
              <select name="warehouseId" className="input" required>
                {whs.map((w) => <option key={w.id} value={w.id}>{w.nom}</option>)}
              </select>
            </label>
            <label className="field block">
              <span className="label">Date de comptage</span>
              <input type="date" name="date" defaultValue={todayISO()} className="input" />
            </label>
            <label className="field block">
              <span className="label">Notes / équipe</span>
              <input name="notes" className="input" placeholder="Comptage tournant profilés" />
            </label>
            <button className="btn btn-primary" type="submit">Ouvrir la session</button>
          </form>
        </Card>

        <Card className="xl:col-span-3" title="Sessions d'inventaire" subtitle="Sélectionner une session pour saisir les comptages" bodyClassName="">
          <div className="scroll-x">
            <table className="tbl">
              <thead><tr><th>Référence</th><th>Dépôt</th><th>Date</th><th>Statut</th><th>Notes</th><th></th></tr></thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.session.id} className={s.session.id === current?.session.id ? "bg-petrol-soft/50" : ""}>
                    <td className="mono font-semibold">{s.session.reference}</td>
                    <td>{s.warehouse}</td>
                    <td>{fmtDate(s.session.date)}</td>
                    <td><StatusBadge statut={s.session.statut} /></td>
                    <td className="max-w-[260px] truncate text-[11.5px] text-muted">{s.session.notes ?? "—"}</td>
                    <td className="text-right"><Link href={`/stock/inventaire?session=${s.session.id}`} className="btn btn-outline btn-sm">Ouvrir</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {sessions.length === 0 ? <div className="p-4"><Empty>Aucune session d&apos;inventaire.</Empty></div> : null}
        </Card>
      </div>

      {current ? (
        <Card
          className="mt-4"
          title={`Comptage — ${current.session.reference}`}
          subtitle={`${current.warehouse} · ${fmtDate(current.session.date)} · ${lines.length} lignes`}
          action={<StatusBadge statut={current.session.statut} />}
          bodyClassName=""
        >
          <div className="flex flex-wrap gap-2 border-b border-line px-4 py-3 text-[11.5px] text-muted">
            <Badge tone="green">{nbComptes} ligne(s) conforme(s)</Badge>
            <Badge tone={ecarts.length ? "red" : "green"}>{ecarts.length} écart(s) constaté(s)</Badge>
            <Badge tone="blue">{lines.length} article(s) au périmètre</Badge>
          </div>
          <form action={saveInventoryCountsAction}>
            <input type="hidden" name="sessionId" value={current.session.id} />
            <div className="scroll-x">
              <table className="tbl">
                <thead>
                  <tr><th>Article</th><th className="num">Théorique</th><th className="num">Physique</th><th className="num">Écart</th><th>Valorisation de l&apos;écart</th></tr>
                </thead>
                <tbody>
                  {lines.map((l) => {
                    const ecart = num(l.line.ecart);
                    return (
                      <tr key={l.line.id}>
                        <td>
                          <div className="font-semibold">{l.reference}</div>
                          <div className="max-w-[260px] truncate text-[11px] text-muted">{l.designation}</div>
                        </td>
                        <td className="num text-muted">{qty(l.line.quantiteTheorique)} <span className="text-[10px]">{l.unite}</span></td>
                        <td className="num">
                          <input
                            type="number"
                            step="0.001"
                            name={`count_${l.line.id}`}
                            defaultValue={num(l.line.quantitePhysique)}
                            className="input input-sm w-24 text-right"
                            disabled={current.session.statut === "valide"}
                          />
                        </td>
                        <td className={`num font-semibold ${ecart < 0 ? "text-red-600" : ecart > 0 ? "text-emerald-700" : "text-muted"}`}>
                          {ecart > 0 ? "+" : ""}{qty(ecart)}
                        </td>
                        <td className="text-[11px] text-muted">{ecart === 0 ? "aucun écart" : `${ecart > 0 ? "excédent" : "manquant"} de ${qty(Math.abs(ecart))} ${l.unite}`}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {lines.length === 0 ? <div className="p-4"><Empty>Aucune ligne : le dépôt sélectionné n&apos;a pas de stock.</Empty></div> : null}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3">
              <span className="text-[11px] text-muted">Enregistrez le comptage puis validez pour générer les ajustements de stock.</span>
              <div className="flex gap-2">
                <button type="submit" className="btn btn-outline" disabled={current.session.statut === "valide"}>Enregistrer le comptage</button>
              </div>
            </div>
          </form>
          {current.session.statut !== "valide" ? (
            <form action={validateInventoryAction} className="flex items-center justify-between gap-2 border-t border-line px-4 py-3">
              <input type="hidden" name="sessionId" value={current.session.id} />
              <Alert tone="amber">La validation écrit les écarts dans le stock et le journal des mouvements. Action définitive.</Alert>
              <button type="submit" className="btn btn-primary whitespace-nowrap">Valider l&apos;inventaire</button>
            </form>
          ) : (
            <div className="border-t border-line px-4 py-3"><Alert tone="green">Inventaire validé — les écarts ont été intégrés au stock.</Alert></div>
          )}
        </Card>
      ) : (
        <Card className="mt-4" title="Inventaire"><Empty>Créez une session pour démarrer un comptage.</Empty></Card>
      )}

      <div className="mt-4">
        <Tabs items={[{ href: "/stock", label: "Niveaux" }, { href: "/stock/mouvements", label: "Mouvements" }, { href: "/stock/inventaire", label: "Inventaire" }].map((t) => ({ ...t, active: t.href === "/stock/inventaire" }))} />
      </div>
    </>
  );
}
