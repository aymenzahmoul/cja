"use client";

import { useMemo, useState } from "react";
import { createDocumentAction } from "@/lib/actions";
import {
  NIVEAUX,
  UNITE_SHORT,
  UNITES,
  addDays,
  amount,
  computeSurMesure,
  computeTotals,
  num,
  priceFor,
  r3,
  todayISO,
} from "@/lib/format";

type ArticleOption = {
  id: number;
  reference: string;
  designation: string;
  unite: string;
  dimension: string | null;
  poidsParMetre: string | null;
  longueurStandard: string | null;
  prixGros: string;
  prixDemiGros: string;
  prixDetail: string;
  prixAchat: string;
  tva: string;
};

type ClientOption = { id: number; raisonSociale: string; niveauPrix: string; conditionsPaiement: number; plafondCredit: string };
type SupplierOption = { id: number; raisonSociale: string; delaiLivraison: number };

type LineState = {
  key: string;
  articleId: number | null;
  designation: string;
  unite: string;
  dimension: string;
  surMesure: boolean;
  longueur: string;
  largeur: string;
  nombre: string;
  quantite: string;
  prixUnitaire: string;
  remisePct: string;
  tva: string;
  poidsParMetre: string;
};

export type BuilderProps = {
  type: string;
  mode: "vente" | "achat";
  clients: ClientOption[];
  suppliers: SupplierOption[];
  articles: ArticleOption[];
  warehouses: { id: number; nom: string }[];
  settings: {
    tvaDefault: string;
    timbreFiscal: string;
    cutWasteMargin: string;
    paymentTermsDays: number;
    conditions: string | null;
  };
  initialClientId?: number;
  initialSupplierId?: number;
  initialArticleId?: number;
};

const newLine = (tva: number): LineState => ({
  key: Math.random().toString(36).slice(2),
  articleId: null,
  designation: "",
  unite: "piece",
  dimension: "",
  surMesure: false,
  longueur: "",
  largeur: "",
  nombre: "1",
  quantite: "1",
  prixUnitaire: "0.000",
  remisePct: "0",
  tva: String(tva),
  poidsParMetre: "0",
});

export function DocumentBuilder(props: BuilderProps) {
  const isPurchase = props.mode === "achat";
  const defaultTva = num(props.settings.tvaDefault) || 19;
  const [partyId, setPartyId] = useState<string>(
    String((isPurchase ? props.initialSupplierId : props.initialClientId) ?? ""),
  );
  const [date, setDate] = useState(todayISO());
  const [warehouseId, setWarehouseId] = useState(String(props.warehouses[0]?.id ?? ""));
  const [remiseGlobale, setRemiseGlobale] = useState("0");
  const [timbre, setTimbre] = useState(
    ["facture", "avoir"].includes(props.type) ? String(num(props.settings.timbreFiscal)) : "0",
  );
  const [notes, setNotes] = useState("");
  const [conditions, setConditions] = useState(props.settings.conditions ?? "Paiement à 30 jours — marchandise vendue au départ de l'entrepôt.");
  const [margeChute, setMargeChute] = useState(String(num(props.settings.cutWasteMargin)));
  const [lines, setLines] = useState<LineState[]>(() => {
    const first = props.initialArticleId ? props.articles.find((a) => a.id === props.initialArticleId) : null;
    const base = newLine(defaultTva);
    const initialLevel = props.clients.find((c) => String(c.id) === String(props.initialClientId))?.niveauPrix ?? "demi_gros";
    if (first) return [fillFromArticle(base, first, initialLevel, isPurchase)];
    return [base];
  });

  const client = props.clients.find((c) => String(c.id) === partyId) ?? null;
  const niveau = client?.niveauPrix ?? "demi_gros";
  const supplier = props.suppliers.find((s) => String(s.id) === partyId) ?? null;

  const dateEcheance = useMemo(() => {
    const days = client?.conditionsPaiement ?? props.settings.paymentTermsDays;
    return addDays(date, days);
  }, [date, client, props.settings.paymentTermsDays]);

  function fillFromArticle(line: LineState, article: ArticleOption, level: string, purchase: boolean): LineState {
    const prix = purchase ? num(article.prixAchat) : priceFor(article, level);
    return {
      ...line,
      articleId: article.id,
      designation: article.designation,
      unite: article.unite,
      dimension: article.dimension ?? "",
      prixUnitaire: prix.toFixed(3),
      tva: num(article.tva) ? String(article.tva) : String(defaultTva),
      poidsParMetre: article.poidsParMetre ?? "0",
      longueur: line.longueur || (article.longueurStandard ? String(num(article.longueurStandard)) : ""),
    };
  }

  function handleArticle(key: string, articleId: string) {
    const article = props.articles.find((a) => String(a.id) === articleId);
    setLines((prev) =>
      prev.map((l) => (l.key === key ? (article ? fillFromArticle(l, article, niveau, isPurchase) : { ...l, articleId: null }) : l)),
    );
  }

  function handleClient(value: string) {
    setPartyId(value);
    const nextClient = props.clients.find((c) => String(c.id) === value);
    const level = nextClient?.niveauPrix ?? "demi_gros";
    if (!isPurchase) {
      setLines((prev) =>
        prev.map((l) => {
          const article = props.articles.find((a) => a.id === l.articleId);
          if (!article) return l;
          return { ...l, prixUnitaire: priceFor(article, level).toFixed(3) };
        }),
      );
    }
  }

  function update(key: string, patch: Partial<LineState>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  const computed = lines.map((l) => {
    const sm = computeSurMesure({
      unite: l.unite,
      longueur: num(l.longueur),
      largeur: num(l.largeur),
      nombre: num(l.nombre),
      poidsParMetre: num(l.poidsParMetre),
      margeChute: num(margeChute),
    });
    const quantite = l.surMesure ? sm.quantite : num(l.quantite);
    const poids = l.surMesure
      ? sm.poids
      : l.unite === "ml" || l.unite === "kg"
        ? r3(quantite * num(l.poidsParMetre))
        : r3(quantite * num(l.poidsParMetre));
    const total = r3(quantite * num(l.prixUnitaire) * (1 - Math.min(100, num(l.remisePct)) / 100));
    return { ...l, quantiteNum: quantite, poidsNum: poids, total };
  });

  const totals = computeTotals(
    computed.map((l) => ({ quantite: l.quantiteNum, prixUnitaire: num(l.prixUnitaire), remisePct: num(l.remisePct), tva: num(l.tva) })),
    num(remiseGlobale),
    num(timbre),
  );
  const totalPoids = r3(computed.reduce((s, l) => s + l.poidsNum, 0));

  const payload = JSON.stringify(
    computed
      .filter((l) => l.designation && l.quantiteNum > 0)
      .map((l) => ({
        articleId: l.articleId,
        reference: props.articles.find((a) => a.id === l.articleId)?.reference ?? null,
        designation: l.designation,
        unite: l.unite,
        dimension: l.dimension,
        longueur: l.surMesure ? num(l.longueur) : null,
        largeur: l.surMesure ? num(l.largeur) : null,
        nombre: l.surMesure ? num(l.nombre) : null,
        surMesure: l.surMesure,
        quantite: l.quantiteNum,
        poids: l.poidsNum,
        prixUnitaire: num(l.prixUnitaire),
        remisePct: num(l.remisePct),
        tva: num(l.tva),
      })),
  );

  const statutPrincipal: Record<string, { value: string; label: string }> = {
    devis: { value: "envoye", label: "Valider et envoyer le devis" },
    commande_client: { value: "valide", label: "Valider la commande" },
    bl: { value: "livre", label: "Valider le BL (sortie de stock)" },
    facture: { value: "emise", label: "Valider la facture (stock + TVA)" },
    avoir: { value: "valide", label: "Valider l'avoir" },
    demande_achat: { value: "valide", label: "Valider la demande" },
    commande_fournisseur: { value: "valide", label: "Valider la commande fournisseur" },
    reception: { value: "receptionne", label: "Valider la réception (entrée stock)" },
    facture_fournisseur: { value: "emise", label: "Enregistrer la facture fournisseur" },
  };
  const principal = statutPrincipal[props.type] ?? { value: "valide", label: "Valider" };

  return (
    <form action={createDocumentAction} className="grid gap-4 xl:grid-cols-[1fr_320px]">
      <input type="hidden" name="type" value={props.type} />
      <input type="hidden" name="lines" value={payload} />
      <input type="hidden" name="dateEcheance" value={["facture", "facture_fournisseur"].includes(props.type) ? dateEcheance : ""} />
      <input type="hidden" name="dateValidite" value={props.type === "devis" ? addDays(date, 30) : ""} />

      <div className="space-y-4">
        <section className="card">
          <div className="card-head">
            <h2 className="card-title">{isPurchase ? "Fournisseur & réception" : "Client & livraison"}</h2>
            <span className="text-[11px] text-muted">Exercice {date.slice(0, 4)}</span>
          </div>
          <div className="card-body grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="field block sm:col-span-2">
              <span className="label">{isPurchase ? "Fournisseur" : "Client"}</span>
              <select
                name={isPurchase ? "supplierId" : "clientId"}
                className="input"
                value={partyId}
                onChange={(e) => handleClient(e.target.value)}
                required
              >
                <option value="">— Sélectionner —</option>
                {isPurchase
                  ? props.suppliers.map((s) => <option key={s.id} value={s.id}>{s.raisonSociale}</option>)
                  : props.clients.map((c) => <option key={c.id} value={c.id}>{c.raisonSociale} · {NIVEAUX[c.niveauPrix]}</option>)}
              </select>
            </label>
            <label className="field block">
              <span className="label">Dépôt</span>
              <select name="warehouseId" className="input" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
                {props.warehouses.map((w) => <option key={w.id} value={w.id}>{w.nom}</option>)}
              </select>
            </label>
            <label className="field block">
              <span className="label">Date du document</span>
              <input type="date" name="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
            </label>
            <label className="field block">
              <span className="label">Niveau de prix appliqué</span>
              <input readOnly value={isPurchase ? "Prix d'achat fournisseur" : NIVEAUX[niveau]} className="input bg-canvas text-muted" />
            </label>
            <label className="field block">
              <span className="label">{isPurchase ? "Délai fournisseur" : "Conditions de règlement"}</span>
              <input readOnly value={isPurchase ? `${supplier?.delaiLivraison ?? 15} jours` : `${client?.conditionsPaiement ?? props.settings.paymentTermsDays} jours — échéance ${dateEcheance}`} className="input bg-canvas text-[11.5px] text-muted" />
            </label>
            {!isPurchase && client ? (
              <div className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-[10.5px] text-muted">
                Plafond : {amount(client.plafondCredit)} TND · ce document : {amount(totals.totalTtc)} TND
              </div>
            ) : null}
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2 className="card-title">Lignes du document</h2>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 text-[11px] text-muted">
                Marge de chute
                <input value={margeChute} onChange={(e) => setMargeChute(e.target.value)} className="input input-sm w-16 text-right" type="number" step="0.5" min="0" />
                %
              </label>
              <button type="button" onClick={() => setLines((p) => [...p, newLine(defaultTva)])} className="btn btn-outline btn-sm">+ Ligne</button>
            </div>
          </div>
          <div className="space-y-3 p-3 sm:p-4">
            {computed.map((l, idx) => (
              <div key={l.key} className="rounded-lg border border-line bg-white p-3">
                <div className="flex flex-wrap items-end gap-2">
                  <div className="min-w-[190px] flex-1">
                    <span className="label">Article {idx + 1}</span>
                    <select value={l.articleId ?? ""} onChange={(e) => handleArticle(l.key, e.target.value)} className="input">
                      <option value="">— Ligne libre / sur mesure —</option>
                      {props.articles.map((a) => <option key={a.id} value={a.id}>{a.reference} · {a.designation}</option>)}
                    </select>
                  </div>
                  <div className="min-w-[160px] flex-[2]">
                    <span className="label">Désignation</span>
                    <input value={l.designation} onChange={(e) => update(l.key, { designation: e.target.value })} className="input" placeholder="Description de la prestation" />
                  </div>
                  <div className="w-28">
                    <span className="label">Unité</span>
                    <select value={l.unite} onChange={(e) => update(l.key, { unite: e.target.value })} className="input">
                      {Object.keys(UNITES).map((u) => <option key={u} value={u}>{UNITE_SHORT[u]}</option>)}
                    </select>
                  </div>
                  <button type="button" onClick={() => setLines((p) => (p.length > 1 ? p.filter((x) => x.key !== l.key) : p))} className="btn btn-ghost btn-sm" title="Supprimer la ligne">✕</button>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-1.5 text-[11.5px] font-medium text-ink">
                    <input type="checkbox" checked={l.surMesure} onChange={(e) => update(l.key, { surMesure: e.target.checked })} className="check" />
                    Commande sur mesure
                  </label>
                  {l.surMesure ? (
                    <div className="flex flex-wrap items-end gap-2">
                      <label className="text-[10.5px] text-muted">Longueur (mm)
                        <input value={l.longueur} onChange={(e) => update(l.key, { longueur: e.target.value })} type="number" step="1" className="input input-sm mt-0.5 w-24 text-right" />
                      </label>
                      <label className="text-[10.5px] text-muted">Largeur (mm)
                        <input value={l.largeur} onChange={(e) => update(l.key, { largeur: e.target.value })} type="number" step="1" className="input input-sm mt-0.5 w-24 text-right" />
                      </label>
                      <label className="text-[10.5px] text-muted">Nombre
                        <input value={l.nombre} onChange={(e) => update(l.key, { nombre: e.target.value })} type="number" step="1" className="input input-sm mt-0.5 w-20 text-right" />
                      </label>
                      <div className="rounded-md border border-petrol/30 bg-petrol-soft px-2 py-1 text-[10.5px] text-petrol-dark">
                        Qté calculée : <b>{l.quantiteNum.toFixed(3)} {UNITE_SHORT[l.unite]}</b> · poids <b>{l.poidsNum.toFixed(3)} kg</b>
                      </div>
                    </div>
                  ) : (
                    <label className="text-[10.5px] text-muted">Quantité
                      <input value={l.quantite} onChange={(e) => update(l.key, { quantite: e.target.value })} type="number" step="0.001" className="input input-sm mt-0.5 w-24 text-right" />
                    </label>
                  )}
                  <label className="text-[10.5px] text-muted">PU HT
                    <input value={l.prixUnitaire} onChange={(e) => update(l.key, { prixUnitaire: e.target.value })} type="number" step="0.001" className="input input-sm mt-0.5 w-24 text-right" />
                  </label>
                  <label className="text-[10.5px] text-muted">Remise %
                    <input value={l.remisePct} onChange={(e) => update(l.key, { remisePct: e.target.value })} type="number" step="0.5" className="input input-sm mt-0.5 w-16 text-right" />
                  </label>
                  <label className="text-[10.5px] text-muted">TVA %
                    <input value={l.tva} onChange={(e) => update(l.key, { tva: e.target.value })} type="number" step="0.5" className="input input-sm mt-0.5 w-16 text-right" />
                  </label>
                  <div className="ml-auto text-right">
                    <div className="text-[10px] uppercase tracking-wide text-muted">Total HT</div>
                    <div className="text-[13.5px] font-semibold tabular-nums">{amount(l.total)}</div>
                  </div>
                </div>
                {l.dimension ? <div className="mt-1 text-[10.5px] text-muted">Format : {l.dimension}</div> : null}
              </div>
            ))}
            <button type="button" onClick={() => setLines((p) => [...p, newLine(defaultTva)])} className="btn btn-outline w-full">+ Ajouter une ligne</button>
          </div>
        </section>

        <section className="card">
          <div className="card-head"><h2 className="card-title">Notes & conditions</h2></div>
          <div className="card-body grid gap-3 sm:grid-cols-2">
            <label className="field block">
              <span className="label">Notes internes / mention sur le document</span>
              <textarea name="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="input" placeholder="Chantier, référence client, instructions de livraison…" />
            </label>
            <label className="field block">
              <span className="label">Conditions</span>
              <textarea name="conditions" value={conditions} onChange={(e) => setConditions(e.target.value)} rows={3} className="input" />
            </label>
          </div>
        </section>
      </div>

      <aside className="space-y-3 xl:sticky xl:top-16 xl:self-start">
        <section className="card">
          <div className="card-head"><h2 className="card-title">Récapitulatif</h2></div>
          <div className="card-body space-y-1.5 text-[12.5px]">
            <Row label="Sous-total brut" value={totals.brut} />
            <Row label="Remises lignes" value={-totals.remiseLignes} />
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted">Remise globale %</span>
              <input name="remiseGlobalePct" value={remiseGlobale} onChange={(e) => setRemiseGlobale(e.target.value)} type="number" step="0.5" min="0" max="100" className="input input-sm w-20 text-right" />
            </div>
            <Row label="Remise globale" value={-totals.remiseGlobale} />
            <div className="my-1 border-t border-line" />
            <Row label="Total HT" value={totals.totalHt} bold />
            {totals.tvaLines.map((t) => <Row key={t.taux} label={`TVA ${t.taux} %`} value={t.montant} />)}
            {["facture", "avoir"].includes(props.type) ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">Timbre fiscal</span>
                <input name="timbre" value={timbre} onChange={(e) => setTimbre(e.target.value)} type="number" step="0.001" min="0" className="input input-sm w-20 text-right" />
              </div>
            ) : (
              <input type="hidden" name="timbre" value="0" />
            )}
            <div className="my-1 border-t border-line" />
            <div className="flex items-baseline justify-between">
              <span className="font-semibold">Total TTC</span>
              <span className="text-[16px] font-bold tabular-nums">{amount(totals.totalTtc)} <span className="text-[10px] font-semibold text-muted">TND</span></span>
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-muted">
              <span>Poids total estimé</span>
              <span className="font-semibold">{totalPoids.toFixed(3)} kg</span>
            </div>
          </div>
          <div className="space-y-2 border-t border-line p-4">
            <button type="submit" name="statut" value="brouillon" className="btn btn-outline w-full">Enregistrer en brouillon</button>
            <button type="submit" name="statut" value={principal.value} className="btn btn-primary w-full">{principal.label}</button>
            <p className="text-[10.5px] leading-snug text-muted">
              La validation d&apos;un BL, d&apos;une facture, d&apos;une réception ou d&apos;un avoir met à jour le stock et le journal comptable.
              Les lignes sur mesure calculent automatiquement la matière et le poids selon l&apos;unité de l&apos;article.
            </p>
          </div>
        </section>
        <section className="card">
          <div className="card-head"><h2 className="card-title">Aide au calcul</h2></div>
          <div className="card-body space-y-1 text-[11px] text-muted">
            <p><b className="text-ink">ml</b> : nombre × longueur (m) × (1 + marge de chute).</p>
            <p><b className="text-ink">m²</b> : nombre × longueur × largeur (m) × (1 + marge).</p>
            <p><b className="text-ink">kg</b> : longueur × poids au mètre × nombre.</p>
            <p><b className="text-ink">pièce</b> : nombre saisi directement.</p>
            <p className="pt-1">Le poids total est calculé avec le poids au mètre de l&apos;article.</p>
          </div>
        </section>
      </aside>
    </form>
  );
}

function Row({ label, value, bold }: { label: string; value: number; bold?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-2 ${bold ? "font-semibold" : ""}`}>
      <span className="text-muted">{label}</span>
      <span className="tabular-nums">{amount(value)}</span>
    </div>
  );
}
