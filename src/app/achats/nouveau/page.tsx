import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { DocumentBuilder } from "@/components/document-builder";
import { Alert, PageHeader, Tabs } from "@/components/ui";
import { getArticles, getSettings, getSuppliers, getWarehouses } from "@/lib/data";
import { DOC_TYPES } from "@/lib/format";

export const dynamic = "force-dynamic";

const TYPES = ["demande_achat", "commande_fournisseur", "reception", "facture_fournisseur"];

export default async function NewPurchasePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; supplierId?: string; err?: string }>;
}) {  await requirePermission("achats");

  const sp = await searchParams;
  const type = TYPES.includes(sp.type ?? "") ? (sp.type as string) : "commande_fournisseur";
  const [suppliers, articles, warehouses, settings] = await Promise.all([getSuppliers(), getArticles(), getWarehouses(), getSettings()]);

  return (
    <>
      <PageHeader
        eyebrow="Achats"
        title={`Nouveau ${DOC_TYPES[type].label.toLowerCase()}`}
        subtitle="Prix d'achat fournisseur, quantités reçues et entrée en stock à la validation de la réception."
      >
        <Link href="/achats" className="btn btn-outline">Liste des achats</Link>
      </PageHeader>

      <Tabs items={TYPES.map((t) => ({ href: `/achats/nouveau?type=${t}`, label: DOC_TYPES[t].short, active: t === type }))} />

      {sp.err ? (
        <div className="mb-3"><Alert tone="red">Ajoutez au moins une ligne avec une quantité supérieure à zéro.</Alert></div>
      ) : null}

      <DocumentBuilder
        type={type}
        mode="achat"
        clients={[]}
        suppliers={suppliers.map((s) => ({ id: s.id, raisonSociale: s.raisonSociale, delaiLivraison: s.delaiLivraison }))}
        articles={articles.filter((a) => a.actif)}
        warehouses={warehouses.map((w) => ({ id: w.id, nom: w.nom }))}
        settings={{
          tvaDefault: settings.tvaDefault,
          timbreFiscal: settings.timbreFiscal,
          cutWasteMargin: settings.cutWasteMargin,
          paymentTermsDays: settings.paymentTermsDays,
          conditions: "Commande fournisseur — livraison franco de port selon conditions négociées.",
        }}
        initialSupplierId={sp.supplierId ? Number(sp.supplierId) : undefined}
      />
    </>
  );
}
