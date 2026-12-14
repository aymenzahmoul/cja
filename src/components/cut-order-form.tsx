"use client";

import { useMemo, useState } from "react";
import { createCutOrderAction } from "@/lib/actions";
import { UNITE_SHORT, amount, computeTotals, num, optimizeBars, todayISO } from "@/lib/format";

type ArticleOption = {
  id: number;
  reference: string;
  designation: string;
  unite: string;
  longueurStandard: string | null;
  poidsParMetre: string | null;
  prixDemiGros: string;
  tva: string;
  dimension: string | null;
};

type Piece = { designation: string; longueur: string; largeur: string; quantite: string };

export function CutOrderForm({
  articles,
  warehouses,
  clients,
  defaultMargin,
  initialArticleId,
}: {
  articles: ArticleOption[];
  warehouses: { id: number; nom: string }[];
  clients: { id: number; raisonSociale: string }[];
  defaultMargin: string;
  initialArticleId?: number;
}) {
  const [articleId, setArticleId] = useState(String(initialArticleId ?? articles[0]?.id ?? ""));
  const article = articles.find((a) => String(a.id) === articleId) ?? articles[0];
  const [longueurBarre, setLongueurBarre] = useState(article?.longueurStandard ? String(num(article.longueurStandard)) : "6000");
  const [marge, setMarge] = useState(defaultMargin);
  const [nombreBarres, setNombreBarres] = useState("");
  const [pieces, setPieces] = useState<Piece[]>([
    { designation: "Montant", longueur: "2100", largeur: "", quantite: "2" },
    { designation: "Traverse", longueur: "1200", largeur: "", quantite: "2" },
  ]);
  const [operateur, setOperateur] = useState("");
  const [notes, setNotes] = useState("");

  const cleanPieces = pieces
    .filter((p) => p.designation && num(p.longueur) > 0 && num(p.quantite) > 0)
    .map((p) => ({ designation: p.designation, longueur: num(p.longueur), largeur: p.largeur ? num(p.largeur) : null, quantite: Math.floor(num(p.quantite)) }));

  const optimisation = useMemo(() => optimizeBars(cleanPieces, num(longueurBarre) || 6000), [cleanPieces, longueurBarre]);
  const withMargin = Math.ceil((optimisation.totalUsed * (1 + num(marge) / 100)) / Math.max(1, num(longueurBarre)));
  const barCount = nombreBarres ? Math.max(1, Math.floor(num(nombreBarres))) : Math.max(1, withMargin || optimisation.barCount);
  const totalPieces = cleanPieces.reduce((s, p) => s + p.quantite, 0);
  const poids = cleanPieces.reduce((s, p) => s + (p.longueur / 1000) * p.quantite * num(article?.poidsParMetre), 0);
  const tarif = computeTotals([{ quantite: barCount * (num(longueurBarre) / 1000), prixUnitaire: num(article?.prixDemiGros), remisePct: 0, tva: num(article?.tva) || 19 }], 0, 0);

  function updatePiece(index: number, patch: Partial<Piece>) {
    setPieces((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  }

  return (
    <form action={createCutOrderAction} className="grid gap-4 xl:grid-cols-[1fr_340px]">
      <input type="hidden" name="pieces" value={JSON.stringify(cleanPieces)} />
      <input type="hidden" name="nombreBarres" value={barCount} />
      <div className="space-y-4">
        <section className="card">
          <div className="card-head"><h2 className="card-title">Matière première & atelier</h2></div>
          <div className="card-body grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="field block sm:col-span-2">
              <span className="label">Matière première (profilé ou tôle)</span>
              <select name="articleId" value={articleId} onChange={(e) => {
                const next = articles.find((a) => String(a.id) === e.target.value);
                setArticleId(e.target.value);
                if (next?.longueurStandard) setLongueurBarre(String(num(next.longueurStandard)));
              }} className="input">
                {articles.map((a) => <option key={a.id} value={a.id}>{a.reference} · {a.designation}</option>)}
              </select>
            </label>
            <label className="field block">
              <span className="label">Dépôt de prélèvement</span>
              <select name="warehouseId" className="input">
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.nom}</option>)}
              </select>
            </label>
            <label className="field block">
              <span className="label">Longueur de barre (mm)</span>
              <input name="longueurBarre" value={longueurBarre} onChange={(e) => setLongueurBarre(e.target.value)} type="number" step="1" className="input" />
            </label>
            <label className="field block">
              <span className="label">Marge de chute (%)</span>
              <input name="margeChute" value={marge} onChange={(e) => setMarge(e.target.value)} type="number" step="0.5" className="input" />
            </label>
            <label className="field block">
              <span className="label">Nombre de barres</span>
              <input value={nombreBarres} onChange={(e) => setNombreBarres(e.target.value)} placeholder={`${withMargin} suggérées`} type="number" step="1" min="1" className="input" />
            </label>
            <label className="field block">
              <span className="label">Date</span>
              <input type="date" name="date" defaultValue={todayISO()} className="input" />
            </label>
            <label className="field block">
              <span className="label">Client (optionnel)</span>
              <select name="clientId" className="input">
                <option value="">— usage interne / stock —</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.raisonSociale}</option>)}
              </select>
            </label>
            <label className="field block">
              <span className="label">Opérateur</span>
              <input name="operateur" value={operateur} onChange={(e) => setOperateur(e.target.value)} className="input" placeholder="Atelier 1 — Ridha" />
            </label>
            <label className="field block sm:col-span-2">
              <span className="label">Notes de fabrication</span>
              <input name="notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="input" placeholder="Chantier, instructions de pose…" />
            </label>
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2 className="card-title">Liste des pièces à découper</h2>
            <button type="button" onClick={() => setPieces((p) => [...p, { designation: "", longueur: "", largeur: "", quantite: "1" }])} className="btn btn-outline btn-sm">+ Pièce</button>
          </div>
          <div className="card-body space-y-2">
            {pieces.map((p, i) => (
              <div key={i} className="flex flex-wrap items-end gap-2 rounded-lg border border-line p-2.5">
                <label className="min-w-[150px] flex-1 text-[10.5px] text-muted">Désignation
                  <input value={p.designation} onChange={(e) => updatePiece(i, { designation: e.target.value })} className="input input-sm mt-0.5" placeholder="Montant, traverse…" />
                </label>
                <label className="text-[10.5px] text-muted">Longueur (mm)
                  <input value={p.longueur} onChange={(e) => updatePiece(i, { longueur: e.target.value })} type="number" step="1" className="input input-sm mt-0.5 w-24 text-right" />
                </label>
                <label className="text-[10.5px] text-muted">Largeur (mm)
                  <input value={p.largeur} onChange={(e) => updatePiece(i, { largeur: e.target.value })} type="number" step="1" className="input input-sm mt-0.5 w-24 text-right" />
                </label>
                <label className="text-[10.5px] text-muted">Quantité
                  <input value={p.quantite} onChange={(e) => updatePiece(i, { quantite: e.target.value })} type="number" step="1" min="1" className="input input-sm mt-0.5 w-20 text-right" />
                </label>
                <div className="ml-auto text-right text-[10.5px] text-muted">
                  Poids estimé
                  <div className="text-[12.5px] font-semibold text-ink">{(num(p.longueur) / 1000 * num(p.quantite) * num(article?.poidsParMetre)).toFixed(3)} kg</div>
                </div>
                <button type="button" onClick={() => setPieces((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev))} className="btn btn-ghost btn-sm">✕</button>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2 className="card-title">Plan de découpe optimisé</h2>
            <span className="text-[11px] text-muted">{optimisation.barCount} barre(s) selon l&apos;algorithme (dégressif)</span>
          </div>
          <div className="card-body space-y-2">
            {optimisation.bars.length === 0 ? (
              <p className="text-[12px] text-muted">Saisissez des pièces pour visualiser l&apos;optimisation.</p>
            ) : (
              optimisation.bars.map((bar, idx) => (
                <div key={idx} className="rounded-lg border border-line p-2">
                  <div className="mb-1 flex items-center justify-between text-[10.5px] text-muted">
                    <span className="font-semibold text-ink">Barre {idx + 1}</span>
                    <span>chute {bar.waste.toFixed(0)} mm ({(100 - (bar.used / Math.max(1, num(longueurBarre))) * 100).toFixed(1)} %)</span>
                  </div>
                  <div className="flex h-6 w-full overflow-hidden rounded bg-canvas">
                    {bar.pieces.map((piece, pi) => (
                      <div
                        key={pi}
                        title={`${piece.designation} — ${piece.longueur} mm`}
                        className="flex items-center justify-center border-r border-white/60 bg-petrol/80 text-[9px] font-semibold text-white last:border-0"
                        style={{ width: `${(piece.longueur / Math.max(1, num(longueurBarre))) * 100}%` }}
                      >
                        {piece.longueur / Math.max(1, num(longueurBarre)) > 0.12 ? piece.designation.slice(0, 10) : ""}
                      </div>
                    ))}
                    <div className="bg-accent/25" style={{ width: `${(bar.waste / Math.max(1, num(longueurBarre))) * 100}%` }} title={`Chute ${bar.waste} mm`} />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <aside className="space-y-3 xl:sticky xl:top-16 xl:self-start">
        <section className="card">
          <div className="card-head"><h2 className="card-title">Synthèse matière</h2></div>
          <div className="card-body space-y-1.5 text-[12.5px]">
            <Row label="Matière" value={article?.reference ?? "—"} />
            <Row label="Pièces" value={`${totalPieces}`} />
            <Row label="Métrage utile" value={`${(optimisation.totalUsed / 1000).toFixed(3)} ml`} />
            <Row label="Chutes générées" value={`${(optimisation.totalWaste / 1000).toFixed(3)} ml`} />
            <Row label="Rendement" value={`${optimisation.yieldPct.toFixed(1)} %`} />
            <div className="my-1 border-t border-line" />
            <Row label="Barres à prélever" value={`${barCount} × ${num(longueurBarre)} mm`} bold />
            <Row label="Matière consommée" value={`${((barCount * num(longueurBarre)) / 1000).toFixed(3)} ml`} />
            <Row label="Poids total pièces" value={`${poids.toFixed(3)} kg`} />
            <div className="my-1 border-t border-line" />
            <Row label="Valeur matière (demi-gros)" value={amount(tarif.totalHt)} />
            <Row label="TVA 19 %" value={amount(tarif.totalTva)} />
            <div className="flex items-baseline justify-between font-semibold">
              <span>Total TTC indicatif</span>
              <span className="tabular-nums">{amount(tarif.totalTtc)} TND</span>
            </div>
          </div>
          <div className="space-y-2 border-t border-line p-4">
            <button type="submit" className="btn btn-primary w-full">Créer l&apos;ordre de découpe</button>
            <p className="text-[10.5px] leading-snug text-muted">
              L&apos;ordre démarre au statut « à faire ». Le passage en « terminé » consomme {barCount} barre(s) du dépôt et alimente le journal de stock.
            </p>
          </div>
        </section>
        <section className="card">
          <div className="card-head"><h2 className="card-title">Fiche atelier</h2></div>
          <div className="card-body text-[11px] leading-snug text-muted">
            <p>La fiche imprimable reprend chaque pièce, le plan de barres et les chutes à déclarer.</p>
            <p className="mt-2">Unité matière : <b className="text-ink">{article ? UNITE_SHORT[article.unite] : "—"}</b> · poids au mètre {num(article?.poidsParMetre).toFixed(3)} kg.</p>
          </div>
        </section>
      </aside>
    </form>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-2 ${bold ? "font-semibold" : ""}`}>
      <span className="text-muted">{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
