import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { CutOrderForm } from "@/components/cut-order-form";
import { Alert, PageHeader } from "@/components/ui";
import { getArticles, getClients, getSettings, getWarehouses } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function NewCutOrderPage({ searchParams }: { searchParams: Promise<{ articleId?: string; err?: string }> }) {  await requirePermission("production");

  const sp = await searchParams;
  const [articles, warehouses, clients, settings] = await Promise.all([getArticles(), getWarehouses(), getClients(), getSettings()]);
  const matieres = articles.filter((a) => ["profil", "tole", "vitrage"].includes(a.famille) && a.actif);

  return (
    <>
      <PageHeader eyebrow="Production" title="Nouvel ordre de découpe" subtitle="Sélection de la matière première, saisie des pièces et optimisation automatique de l'utilisation des barres.">
        <Link href="/production" className="btn btn-outline">Ordres de découpe</Link>
      </PageHeader>
      {sp.err ? <div className="mb-3"><Alert tone="red">Vérifiez la matière, le dépôt et les pièces saisies.</Alert></div> : null}
      <CutOrderForm
        articles={matieres.map((a) => ({
          id: a.id,
          reference: a.reference,
          designation: a.designation,
          unite: a.unite,
          longueurStandard: a.longueurStandard,
          poidsParMetre: a.poidsParMetre,
          prixDemiGros: a.prixDemiGros,
          tva: a.tva,
          dimension: a.dimension,
        }))}
        warehouses={warehouses.map((w) => ({ id: w.id, nom: w.nom }))}
        clients={clients.map((c) => ({ id: c.id, raisonSociale: c.raisonSociale }))}
        defaultMargin={settings.cutWasteMargin}
        initialArticleId={sp.articleId ? Number(sp.articleId) : undefined}
      />
    </>
  );
}
