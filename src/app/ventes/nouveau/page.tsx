import { requirePermission } from "@/lib/auth";
import Link from "next/link";
import { DocumentBuilder } from "@/components/document-builder";
import { Alert, PageHeader, Tabs } from "@/components/ui";
import { getArticles, getClients, getSettings, getWarehouses } from "@/lib/data";
import { DOC_TYPES } from "@/lib/format";

export const dynamic = "force-dynamic";

const TYPES = ["devis", "commande_client", "bl", "facture", "avoir"];

export default async function NewSalePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; clientId?: string; articleId?: string; err?: string }>;
}) {  await requirePermission("ventes");

  const sp = await searchParams;
  const type = TYPES.includes(sp.type ?? "") ? (sp.type as string) : "devis";
  const [clients, articles, warehouses, settings] = await Promise.all([getClients(), getArticles(), getWarehouses(), getSettings()]);

  return (
    <>
      <PageHeader
        eyebrow="Ventes"
        title={`Nouveau ${DOC_TYPES[type].label.toLowerCase()}`}
        subtitle="Numérotation automatique, tarifs par niveau de client, remises par ligne, TVA et timbre fiscal — les lignes sur mesure calculent matière et poids."
      >
        <Link href="/ventes" className="btn btn-outline">Liste des documents</Link>
      </PageHeader>

      <Tabs items={TYPES.map((t) => ({ href: `/ventes/nouveau?type=${t}`, label: DOC_TYPES[t].short, active: t === type }))} />

      {sp.err ? (
        <div className="mb-3">
          <Alert tone="red">{sp.err === "lignes" ? "Ajoutez au moins une ligne valide (quantité > 0) avant d'enregistrer." : "Veuillez vérifier les informations saisies."}</Alert>
        </div>
      ) : null}

      <DocumentBuilder
        type={type}
        mode="vente"
        clients={clients.map((c) => ({ id: c.id, raisonSociale: c.raisonSociale, niveauPrix: c.niveauPrix, conditionsPaiement: c.conditionsPaiement, plafondCredit: c.plafondCredit }))}
        suppliers={[]}
        articles={articles.filter((a) => a.actif)}
        warehouses={warehouses.map((w) => ({ id: w.id, nom: w.nom }))}
        settings={{
          tvaDefault: settings.tvaDefault,
          timbreFiscal: settings.timbreFiscal,
          cutWasteMargin: settings.cutWasteMargin,
          paymentTermsDays: settings.paymentTermsDays,
          conditions: "Paiement à 30 jours — marchandise vendue au départ de l'entrepôt. Tout retard entraîne des pénalités.",
        }}
        initialClientId={sp.clientId ? Number(sp.clientId) : undefined}
        initialArticleId={sp.articleId ? Number(sp.articleId) : undefined}
      />
    </>
  );
}
