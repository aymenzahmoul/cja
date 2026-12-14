import { getDashboard } from "@/lib/data";
import { handle, jsonOk } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const d = await getDashboard();
    return jsonOk(
      serialize({
        year: d.year,
        kpi: {
          caHt: d.caHt,
          caTtc: d.caTtc,
          tvaCollectee: d.tvaCollectee,
          encaisse: d.encaisse,
          decaisse: d.decaisse,
          creances: d.creances,
          dettes: d.dettes,
          valeurStock: d.valeurStock,
          clientsActifs: d.clientsActifs,
          nbFactures: d.nbFactures,
        },
        months: d.months,
        alertes: d.alertes,
        impayes: d.impayes,
        devisEnCours: d.devisEnCours,
        cutOrdersOuverts: d.cutList,
        topClients: d.topClients,
        recentDocuments: d.recentDocs,
      }),
      { currency: "TND", decimals: 3 },
    );
  });
}
