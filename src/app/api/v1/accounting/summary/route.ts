import { getDocuments, getPayments } from "@/lib/data";
import { handle, jsonOk } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { num, r3 } from "@/lib/format";

export const dynamic = "force-dynamic";

/** Synthèse comptable : TVA, timbres, trésorerie et contrôle de cohérence. */
export async function GET(request: Request) {
  return handle(request, async () => {
    const url = new URL(request.url);
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const documents = await getDocuments();
    const payments = await getPayments();
    const inRange = (date: string) => (!from || date >= from) && (!to || date <= to);

    const factures = documents.filter((d) => d.type === "facture" && d.statut !== "annule" && inRange(d.date));
    const avoirs = documents.filter((d) => d.type === "avoir" && d.statut !== "annule" && inRange(d.date));
    const achats = documents.filter((d) => d.type === "facture_fournisseur" && d.statut !== "annule" && inRange(d.date));
    const encaissements = payments.filter((p) => p.payment.sens === "encaissement" && inRange(p.payment.date));
    const decaissements = payments.filter((p) => p.payment.sens === "decaissement" && inRange(p.payment.date));

    const tvaCollectee = r3(factures.reduce((s, d) => s + num(d.totalTva), 0) - avoirs.reduce((s, d) => s + num(d.totalTva), 0));
    const tvaDeductible = r3(achats.reduce((s, d) => s + num(d.totalTva), 0));
    const timbres = r3(factures.reduce((s, d) => s + num(d.timbre), 0));
    const ventesHt = r3(factures.reduce((s, d) => s + num(d.totalHt), 0) - avoirs.reduce((s, d) => s + num(d.totalHt), 0));
    const achatsHt = r3(achats.reduce((s, d) => s + num(d.totalHt), 0));
    const encaisse = r3(encaissements.reduce((s, p) => s + num(p.payment.montant), 0));
    const decaisse = r3(decaissements.reduce((s, p) => s + num(p.payment.montant), 0));
    const clientsEnRetard = factures.filter((d) => d.dateEcheance && d.dateEcheance < new Date().toISOString().slice(0, 10) && num(d.totalTtc) - num(d.totalPaye) > 0.001);

    return jsonOk(
      serialize({
        periode: { from: from ?? null, to: to ?? null },
        ventes: { ht: ventesHt, tva: tvaCollectee, timbres, factures: factures.length, avoirs: avoirs.length },
        achats: { ht: achatsHt, tva: tvaDeductible, factures: achats.length },
        tva: { collectee: tvaCollectee, deductible: tvaDeductible, netteDue: r3(Math.max(0, tvaCollectee - tvaDeductible)) },
        tresorerie: {
          encaisse,
          decaisse,
          solde: r3(encaisse - decaisse),
          encaissements: encaissements.length,
          decaissements: decaissements.length,
          aEncaisser: r3(payments.filter((p) => p.payment.statut === "a_encaisser").reduce((s, p) => s + num(p.payment.montant), 0)),
        },
        creances: {
          total: r3(factures.reduce((s, d) => s + Math.max(0, num(d.totalTtc) - num(d.totalPaye)), 0)),
          facturesEnRetard: clientsEnRetard.length,
          montantEnRetard: r3(clientsEnRetard.reduce((s, d) => s + Math.max(0, num(d.totalTtc) - num(d.totalPaye)), 0)),
        },
        margeBrute: r3(ventesHt - achatsHt),
      }),
      { currency: "TND", decimals: 3 },
    );
  });
}
