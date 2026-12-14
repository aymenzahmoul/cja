import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { Card, Empty, PageHeader, Stat, Tabs } from "@/components/ui";
import { SupplierForm } from "@/components/forms";
import { getSupplierStats, getSuppliers } from "@/lib/data";
import { amount } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SuppliersPage({ searchParams }: { searchParams: Promise<{ q?: string; ok?: string }> }) {  await requirePermission("fournisseurs");

  const sp = await searchParams;
  const [list, stats] = await Promise.all([getSuppliers(), getSupplierStats()]);
  const q = (sp.q ?? "").toLowerCase();
  const filtered = list.filter((s) => !q || [s.raisonSociale, s.code, s.ville, s.matriculeFiscal].join(" ").toLowerCase().includes(q));
  const totalAchats = [...stats.values()].reduce((s, v) => s + v.achats, 0);
  const totalDettes = [...stats.values()].reduce((s, v) => s + Math.max(0, v.solde), 0);

  return (
    <>
      <PageHeader eyebrow="Référentiel" title="Fournisseurs" subtitle="Profilés, tôles, accessoires et vitrages — délais de livraison, conditions d'achat et suivi des règlements.">
        <span className="rounded-lg border border-line bg-white px-3 py-2 text-[11.5px] text-muted">{list.length} fournisseurs</span>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Achats facturés TTC" value={amount(totalAchats)} suffix="TND" tone="violet" icon="↓" />
        <Stat label="Dettes fournisseurs" value={amount(totalDettes)} suffix="TND" tone={totalDettes > 0 ? "amber" : "green"} icon="⌛" />
        <Stat label="Délai moyen de livraison" value={String(Math.round(list.reduce((s, x) => s + x.delaiLivraison, 0) / Math.max(1, list.length)))} suffix="jours" tone="blue" icon="◷" />
        <Stat label="Fournisseurs actifs" value={String(list.filter((s) => s.actif).length)} tone="teal" icon="◆" />
      </div>

      <div className="mt-4">
        <Tabs items={[{ href: "/fournisseurs", label: "Tous les fournisseurs", active: true, count: list.length }]} />
      </div>

      <Card
        title="Liste des fournisseurs"
        subtitle="Solde = factures fournisseurs TTC − décaissements"
        action={
          <form className="flex items-center gap-2" action="/fournisseurs">
            <input name="q" defaultValue={sp.q ?? ""} className="input input-sm w-48" placeholder="Rechercher…" />
            <button className="btn btn-outline btn-sm">Rechercher</button>
          </form>
        }
        bodyClassName=""
      >
        <div className="scroll-x">
          <table className="tbl">
            <thead>
              <tr>
                <th>Code</th>
                <th>Raison sociale</th>
                <th>Contact</th>
                <th className="num">Délai</th>
                <th>Conditions d&apos;achat</th>
                <th className="num">Achats TTC</th>
                <th className="num">Solde dû</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const st = stats.get(s.id);
                return (
                  <tr key={s.id}>
                    <td className="mono text-[11.5px] text-muted">{s.code}</td>
                    <td>
                      <Link href={`/fournisseurs/${s.id}`} className="font-semibold hover:text-petrol">{s.raisonSociale}</Link>
                      <div className="text-[11px] text-muted">{s.ville} · {s.matriculeFiscal ?? "sans MF"}</div>
                    </td>
                    <td className="text-[11.5px]">{s.contactNom ?? "—"}<div className="text-muted">{s.telephone ?? "—"}</div></td>
                    <td className="num">{s.delaiLivraison} j</td>
                    <td className="max-w-[220px] truncate text-[11.5px] text-muted">{s.conditionsAchat ?? "—"}</td>
                    <td className="num">{amount(st?.achats ?? 0)}</td>
                    <td className={`num font-semibold ${(st?.solde ?? 0) > 0 ? "text-amber-700" : "text-emerald-700"}`}>{amount(st?.solde ?? 0)}</td>
                    <td className="text-right"><Link href={`/fournisseurs/${s.id}`} className="btn btn-outline btn-sm">Ouvrir</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 ? <div className="p-4"><Empty>Aucun fournisseur trouvé.</Empty></div> : null}
      </Card>

      <details className="card mt-4">
        <summary className="card-head cursor-pointer list-none">
          <div>
            <h2 className="card-title">Nouveau fournisseur</h2>
            <p className="mt-0.5 text-[12px] text-muted">Délais de livraison et conditions d&apos;achat par défaut.</p>
          </div>
          <span className="btn btn-primary btn-sm">+ Ajouter</span>
        </summary>
        <div className="card-body border-t border-line"><SupplierForm /></div>
      </details>
    </>
  );
}
