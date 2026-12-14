import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { Badge, Card, Empty, PageHeader, Progress, Stat, StatusBadge, Tabs } from "@/components/ui";
import { getCutOrders, getOffcuts } from "@/lib/data";
import { UNITE_SHORT, amount, fmtDate, num, qty } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ProductionPage({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {  await requirePermission("production");

  const sp = await searchParams;
  const [orders, chutes] = await Promise.all([getCutOrders(), getOffcuts()]);
  const statut = sp.statut ?? "tous";
  const filtered = statut === "tous" ? orders : orders.filter((o) => o.statut === statut);
  const pieces = orders.reduce((s, o) => s + o.pieces.reduce((x, p) => x + p.quantite, 0), 0);
  const chutesDispo = chutes.filter((c) => c.offcut.statut === "disponible");

  return (
    <>
      <PageHeader eyebrow="Production & découpe" title="Ordres de découpe" subtitle="Optimisation des barres, suivi des états (à faire, en cours, terminé) et déclaration des chutes réutilisables.">
        <Link href="/stock" className="btn btn-outline">Chutes & stock</Link>
        <Link href="/production/nouveau" className="btn btn-primary">Nouvel ordre de découpe</Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Ordres à faire" value={String(orders.filter((o) => o.statut === "a_faire").length)} tone="slate" icon="◷" />
        <Stat label="En cours d'atelier" value={String(orders.filter((o) => o.statut === "en_cours").length)} tone="amber" icon="⚙" />
        <Stat label="Pièces découpées" value={qty(pieces)} tone="teal" icon="✦" hint={`${orders.filter((o) => o.statut === "termine").length} ordres terminés`} />
        <Stat label="Chutes disponibles" value={String(chutesDispo.reduce((s, c) => s + c.offcut.quantite, 0))} suffix="pcs" tone="green" icon="↻" />
      </div>

      <div className="mt-4">
        <Tabs
          items={[
            { href: "/production", label: "Tous", active: statut === "tous", count: orders.length },
            { href: "/production?statut=a_faire", label: "À faire", active: statut === "a_faire", count: orders.filter((o) => o.statut === "a_faire").length },
            { href: "/production?statut=en_cours", label: "En cours", active: statut === "en_cours", count: orders.filter((o) => o.statut === "en_cours").length },
            { href: "/production?statut=termine", label: "Terminés", active: statut === "termine", count: orders.filter((o) => o.statut === "termine").length },
          ]}
        />
      </div>

      <Card title="Ordres de fabrication" subtitle="Cliquez sur un numéro pour ouvrir la fiche de découpe" bodyClassName="">
        <div className="scroll-x">
          <table className="tbl">
            <thead>
              <tr><th>Numéro</th><th>Date</th><th>Matière</th><th>Client</th><th className="num">Pièces</th><th className="num">Barres</th><th className="num">Poids</th><th>Opérateur</th><th>Statut</th><th></th></tr>
            </thead>
            <tbody>
              {filtered.map((o) => {
                const nb = o.pieces.reduce((s, p) => s + p.quantite, 0);
                const poids = o.pieces.reduce((s, p) => s + num(p.poids), 0);
                return (
                  <tr key={o.id}>
                    <td><Link href={`/production/${o.id}`} className="link mono">{o.numero}</Link></td>
                    <td className="whitespace-nowrap">{fmtDate(o.date)}</td>
                    <td>
                      <div className="font-semibold">{o.articleRef}</div>
                      <div className="max-w-[220px] truncate text-[11px] text-muted">{o.articleName}</div>
                    </td>
                    <td className="max-w-[160px] truncate text-[11.5px]">{o.clientName ?? "usage interne"}</td>
                    <td className="num">{nb}</td>
                    <td className="num">{o.nombreBarres} × {num(o.longueurBarre)} mm</td>
                    <td className="num">{poids.toFixed(3)} kg</td>
                    <td className="text-[11.5px] text-muted">{o.operateur ?? "—"}</td>
                    <td><StatusBadge statut={o.statut} /></td>
                    <td className="text-right"><Link href={`/production/${o.id}`} className="btn btn-outline btn-sm">Fiche</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 ? <div className="p-4"><Empty>Aucun ordre de découpe.</Empty></div> : null}
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Charge d'atelier" subtitle="Barres à prélever par matière" bodyClassName="">
          <table className="tbl">
            <thead><tr><th>Matière</th><th className="num">Barres</th><th className="num">Métrage</th><th className="num">Valeur matière</th><th>Avancement</th></tr></thead>
            <tbody>
              {Object.values(
                orders.reduce<Record<string, { ref: string; bars: number; meters: number }>>((acc, o) => {
                  const key = o.articleRef ?? "—";
                  acc[key] = acc[key] ?? { ref: key, bars: 0, meters: 0 };
                  acc[key].bars += o.nombreBarres;
                  acc[key].meters += (o.nombreBarres * num(o.longueurBarre)) / 1000;
                  return acc;
                }, {}),
              ).map((r) => {
                const max = Math.max(...orders.map((o) => o.nombreBarres), 1);
                return (
                  <tr key={r.ref}>
                    <td className="font-semibold">{r.ref}</td>
                    <td className="num">{r.bars}</td>
                    <td className="num">{r.meters.toFixed(3)} ml</td>
                    <td className="num">{amount(r.meters * 9.2)}</td>
                    <td className="w-[110px]"><Progress value={r.bars} max={max} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
        <Card title="Dernières chutes déclarées" subtitle="Réutilisables ou déclassées" bodyClassName="">
          <ul className="divide-y divide-line">
            {chutes.slice(0, 6).map((c) => (
              <li key={c.offcut.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-[12px]">
                <div className="min-w-0">
                  <div className="truncate font-medium">{c.reference} · {num(c.offcut.longueur)} mm</div>
                  <div className="truncate text-[11px] text-muted">{c.offcut.origine ?? "—"}</div>
                </div>
                <div className="text-right">
                  <Badge tone={c.offcut.statut === "disponible" ? "green" : c.offcut.statut === "reutilisee" ? "blue" : "slate"}>{c.offcut.statut}</Badge>
                  <div className="mt-0.5 text-[10.5px] text-muted">{c.offcut.quantite} × {UNITE_SHORT.ml}</div>
                </div>
              </li>
            ))}
            {chutes.length === 0 ? <li className="p-4"><Empty>Aucune chute déclarée.</Empty></li> : null}
          </ul>
        </Card>
      </div>
    </>
  );
}
