import { getClients, getDocuments, getPayments, getStockOverview, getSuppliers, getArticles, getCutOrders } from "@/lib/data";
import { handle, jsonError } from "@/lib/api/http";
import { csvResponse, type Column } from "@/lib/api/csv";
import { num } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ resource: string }> }) {
  return handle(request, async () => {
    const { resource } = await params;
    const stamp = new Date().toISOString().slice(0, 10);

    if (resource === "clients") {
      const rows = await getClients();
      const columns: Column<(typeof rows)[number]>[] = [
        { key: "code", label: "Code", value: (r) => r.code },
        { key: "raisonSociale", label: "Raison sociale", value: (r) => r.raisonSociale },
        { key: "categorie", label: "Categorie", value: (r) => r.categorie },
        { key: "niveauPrix", label: "Niveau de prix", value: (r) => r.niveauPrix },
        { key: "matriculeFiscal", label: "Matricule fiscal", value: (r) => r.matriculeFiscal },
        { key: "telephone", label: "Telephone", value: (r) => r.telephone },
        { key: "email", label: "Email", value: (r) => r.email },
        { key: "ville", label: "Ville", value: (r) => r.ville },
        { key: "conditions", label: "Conditions (jours)", value: (r) => r.conditionsPaiement },
        { key: "plafond", label: "Plafond credit TND", value: (r) => num(r.plafondCredit).toFixed(3) },
        { key: "actif", label: "Actif", value: (r) => (r.actif ? "Oui" : "Non") },
      ];
      return csvResponse(`clients-${stamp}.csv`, rows, columns);
    }

    if (resource === "suppliers") {
      const rows = await getSuppliers();
      return csvResponse(
        `fournisseurs-${stamp}.csv`,
        rows,
        [
          { key: "code", label: "Code", value: (r) => r.code },
          { key: "raisonSociale", label: "Raison sociale", value: (r) => r.raisonSociale },
          { key: "matriculeFiscal", label: "Matricule fiscal", value: (r) => r.matriculeFiscal },
          { key: "ville", label: "Ville", value: (r) => r.ville },
          { key: "telephone", label: "Telephone", value: (r) => r.telephone },
          { key: "delai", label: "Delai livraison (jours)", value: (r) => r.delaiLivraison },
          { key: "conditions", label: "Conditions achat", value: (r) => r.conditionsAchat },
        ],
      );
    }

    if (resource === "articles") {
      const rows = await getArticles();
      return csvResponse(
        `articles-${stamp}.csv`,
        rows,
        [
          { key: "reference", label: "Reference", value: (r) => r.reference },
          { key: "designation", label: "Designation", value: (r) => r.designation },
          { key: "famille", label: "Famille", value: (r) => r.famille },
          { key: "unite", label: "Unite", value: (r) => r.unite },
          { key: "dimension", label: "Dimension", value: (r) => r.dimension },
          { key: "poids", label: "Poids au metre", value: (r) => num(r.poidsParMetre).toFixed(4) },
          { key: "achat", label: "Prix achat TND", value: (r) => num(r.prixAchat).toFixed(3) },
          { key: "gros", label: "Prix gros TND", value: (r) => num(r.prixGros).toFixed(3) },
          { key: "demiGros", label: "Prix demi-gros TND", value: (r) => num(r.prixDemiGros).toFixed(3) },
          { key: "detail", label: "Prix detail TND", value: (r) => num(r.prixDetail).toFixed(3) },
          { key: "tva", label: "TVA %", value: (r) => num(r.tva).toFixed(2) },
          { key: "seuil", label: "Seuil mini", value: (r) => num(r.seuilMin).toFixed(3) },
        ],
      );
    }

    if (resource === "stock") {
      const { rows, warehouses } = await getStockOverview();
      return csvResponse(
        `stock-${stamp}.csv`,
        rows,
        [
          { key: "reference", label: "Reference", value: (r) => r.reference },
          { key: "designation", label: "Designation", value: (r) => r.designation },
          { key: "famille", label: "Famille", value: (r) => r.famille },
          { key: "unite", label: "Unite", value: (r) => r.unite },
          ...warehouses.map((w) => ({
            key: `wh${w.id}`,
            label: w.nom,
            value: (r: (typeof rows)[number]) => r.warehouses.find((x) => x.id === w.id)?.quantite ?? 0,
          })),
          { key: "total", label: "Total", value: (r) => r.total },
          { key: "seuil", label: "Seuil", value: (r) => r.seuilMin },
          { key: "valeur", label: "Valeur TND", value: (r) => r.valeur.toFixed(3) },
        ],
      );
    }

    if (resource === "documents") {
      const rows = await getDocuments();
      return csvResponse(
        `documents-${stamp}.csv`,
        rows,
        [
          { key: "numero", label: "Numero", value: (r) => r.numero },
          { key: "type", label: "Type", value: (r) => r.type },
          { key: "date", label: "Date", value: (r) => r.date },
          { key: "tiers", label: "Tiers", value: (r) => r.clientName ?? r.supplierName ?? "" },
          { key: "statut", label: "Statut", value: (r) => r.statut },
          { key: "ht", label: "Total HT", value: (r) => num(r.totalHt).toFixed(3) },
          { key: "tva", label: "TVA", value: (r) => num(r.totalTva).toFixed(3) },
          { key: "timbre", label: "Timbre", value: (r) => num(r.timbre).toFixed(3) },
          { key: "ttc", label: "Total TTC", value: (r) => num(r.totalTtc).toFixed(3) },
          { key: "paye", label: "Paye", value: (r) => num(r.totalPaye).toFixed(3) },
          { key: "echeance", label: "Echeance", value: (r) => r.dateEcheance ?? "" },
        ],
      );
    }

    if (resource === "payments") {
      const rows = await getPayments();
      return csvResponse(
        `reglements-${stamp}.csv`,
        rows,
        [
          { key: "date", label: "Date", value: (r) => r.payment.date },
          { key: "sens", label: "Sens", value: (r) => r.payment.sens },
          { key: "mode", label: "Mode", value: (r) => r.payment.mode },
          { key: "tiers", label: "Tiers", value: (r) => r.clientName ?? r.supplierName ?? "" },
          { key: "document", label: "Document", value: (r) => r.docNumero ?? "" },
          { key: "reference", label: "Reference", value: (r) => r.payment.reference ?? "" },
          { key: "montant", label: "Montant TND", value: (r) => num(r.payment.montant).toFixed(3) },
          { key: "statut", label: "Statut", value: (r) => r.payment.statut },
        ],
      );
    }

    if (resource === "cut-orders") {
      const rows = await getCutOrders();
      return csvResponse(
        `ordres-decoupe-${stamp}.csv`,
        rows,
        [
          { key: "numero", label: "Numero", value: (r) => r.numero },
          { key: "date", label: "Date", value: (r) => r.date },
          { key: "statut", label: "Statut", value: (r) => r.statut },
          { key: "article", label: "Matiere", value: (r) => r.articleRef ?? "" },
          { key: "client", label: "Client", value: (r) => r.clientName ?? "" },
          { key: "barres", label: "Barres", value: (r) => r.nombreBarres },
          { key: "longueur", label: "Longueur barre", value: (r) => num(r.longueurBarre).toFixed(1) },
          { key: "pieces", label: "Pieces", value: (r) => r.pieces.reduce((s, p) => s + p.quantite, 0) },
          { key: "operateur", label: "Operateur", value: (r) => r.operateur ?? "" },
        ],
      );
    }

    return jsonError(
      "Ressource d'export inconnue. Valeurs acceptées : clients, suppliers, articles, stock, documents, payments, cut-orders.",
      404,
    );
  });
}
