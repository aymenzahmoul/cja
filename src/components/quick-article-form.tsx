"use client";

import { useMemo, useState } from "react";
import { ImagePicker } from "@/components/image-picker";
import { quickAddArticleAction } from "@/lib/actions";
import { SERIES, serieInfo, suggestReference } from "@/lib/catalogue";
import { FAMILLES, UNITES, UNITE_SHORT, amount } from "@/lib/format";

const OTHER = "__autre__";

/**
 * Ajout rapide d'un article au stock : 6 champs essentiels, une photo
 * facultative, le reste est calculé (référence suivante de la série, tarifs
 * gros / demi-gros, métrage à partir du nombre de barres).
 */
export function QuickArticleForm({
  existingRefs,
  warehouses,
  defaultSerie,
}: {
  existingRefs: string[];
  warehouses: { id: number; nom: string }[];
  defaultSerie?: string;
}) {
  const initial = defaultSerie && defaultSerie.trim() ? defaultSerie.trim() : "67";
  const known = SERIES.some((s) => s.key === initial);
  const [serieChoice, setSerieChoice] = useState(known ? initial : OTHER);
  const [customSerie, setCustomSerie] = useState(known ? "" : initial);
  const serie = serieChoice === OTHER ? customSerie.trim() : serieChoice;
  const info = serieInfo(serie);

  const [reference, setReference] = useState(() => suggestReference(initial, existingRefs));
  const [referenceEdited, setReferenceEdited] = useState(false);
  const [designation, setDesignation] = useState("");
  const [famille, setFamille] = useState(info.famille);
  const [unite, setUnite] = useState(info.unite);
  const [prixAchat, setPrixAchat] = useState("");
  const [prixVente, setPrixVente] = useState("");
  const [bars, setBars] = useState("");
  const [barLength, setBarLength] = useState("6");
  const [quantity, setQuantity] = useState("");
  const [seuil, setSeuil] = useState("");

  const isProfile = famille === "profil" && unite === "ml";
  const num = (v: string) => {
    const n = Number(String(v).replace(",", "."));
    return Number.isFinite(n) ? n : 0;
  };
  const stockQuantity = isProfile ? num(bars) * num(barLength) : num(quantity);
  const vente = num(prixVente);
  const achat = num(prixAchat);
  const marge = vente > 0 ? ((vente - achat) / vente) * 100 : 0;
  const duplicate = useMemo(() => existingRefs.some((r) => r.toLowerCase() === reference.trim().toLowerCase()), [existingRefs, reference]);

  function chooseSerie(value: string) {
    setSerieChoice(value);
    const next = value === OTHER ? serieInfo(customSerie) : serieInfo(value);
    setFamille(next.famille);
    setUnite(next.unite);
    if (!referenceEdited) setReference(value === OTHER ? "" : suggestReference(value, existingRefs));
  }

  return (
    <form action={quickAddArticleAction} className="space-y-4">
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="quantite" value={stockQuantity > 0 ? stockQuantity.toFixed(3) : "0"} />
      <input type="hidden" name="longueurStandard" value={isProfile ? String(num(barLength) * 1000) : "0"} />

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="field block">
          <span className="label">Série</span>
          <select className="input" value={serieChoice} onChange={(e) => chooseSerie(e.target.value)}>
            {SERIES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label} — {s.usage.split(" — ")[0]}
              </option>
            ))}
            <option value={OTHER}>Autre série…</option>
          </select>
          {serieChoice === OTHER ? (
            <input
              className="input mt-1.5"
              placeholder="Numéro ou nom de la série (ex. 52)"
              value={customSerie}
              onChange={(e) => {
                setCustomSerie(e.target.value);
                if (!referenceEdited) setReference(suggestReference(e.target.value, existingRefs));
              }}
            />
          ) : null}
        </label>

        <label className="field block">
          <span className="label">Référence *</span>
          <input
            name="reference"
            required
            className="input mono"
            placeholder="ex. 67113"
            value={reference}
            aria-invalid={duplicate || undefined}
            onChange={(e) => {
              setReference(e.target.value);
              setReferenceEdited(true);
            }}
          />
          {duplicate ? (
            <span className="field-error">Cette référence existe déjà.</span>
          ) : (
            <span className="field-hint">Proposée automatiquement : prochaine référence libre de la série.</span>
          )}
        </label>

        <label className="field block sm:col-span-2">
          <span className="label">Désignation *</span>
          <input
            name="designation"
            required
            className="input"
            placeholder="ex. Ouvrant fenêtre série 67"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
          />
        </label>

        <label className="field block">
          <span className="label">Prix d&apos;achat (TND)</span>
          <input name="prixAchat" type="number" step="0.001" min="0" className="input" placeholder="0.000" value={prixAchat} onChange={(e) => setPrixAchat(e.target.value)} />
        </label>
        <label className="field block">
          <span className="label">Prix de vente (TND) *</span>
          <input name="prixVente" type="number" step="0.001" min="0" required className="input" placeholder="0.000" value={prixVente} onChange={(e) => setPrixVente(e.target.value)} />
          <span className="field-hint">
            {vente > 0
              ? `Demi-gros ${amount(vente * 0.94)} · gros ${amount(vente * 0.88)} · marge ${marge.toFixed(0)} %`
              : "Les tarifs demi-gros et gros sont calculés automatiquement."}
          </span>
        </label>
      </div>

      <div className="rounded-lg border border-line bg-canvas p-3">
        <div className="eyebrow mb-2">Stock initial</div>
        <div className="grid gap-3 sm:grid-cols-4">
          {isProfile ? (
            <>
              <label className="field block">
                <span className="label">Nombre de barres</span>
                <input type="number" step="1" min="0" className="input" placeholder="0" value={bars} onChange={(e) => setBars(e.target.value)} />
              </label>
              <label className="field block">
                <span className="label">Longueur d&apos;une barre (m)</span>
                <input type="number" step="0.1" min="0.1" className="input" value={barLength} onChange={(e) => setBarLength(e.target.value)} />
              </label>
            </>
          ) : (
            <label className="field block sm:col-span-2">
              <span className="label">Quantité en stock ({UNITE_SHORT[unite] ?? unite})</span>
              <input type="number" step="0.001" min="0" className="input" placeholder="0" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </label>
          )}
          <label className="field block">
            <span className="label">Dépôt</span>
            <select name="warehouseId" className="input">
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.nom}
                </option>
              ))}
            </select>
          </label>
          <label className="field block">
            <span className="label">Seuil d&apos;alerte ({UNITE_SHORT[unite] ?? unite})</span>
            <input name="seuilMin" type="number" step="0.001" min="0" className="input" placeholder="0" value={seuil} onChange={(e) => setSeuil(e.target.value)} />
          </label>
        </div>
        {isProfile ? (
          <p className="mt-2 text-[11.5px] text-muted">
            Stock enregistré : <b className="text-ink">{stockQuantity.toFixed(1)} ml</b>
            {num(bars) > 0 ? ` (${num(bars)} barre(s) de ${num(barLength)} m)` : ""}
          </p>
        ) : null}
      </div>

      <div>
        <div className="label">Photo du produit</div>
        <ImagePicker />
      </div>

      <details className="rounded-lg border border-line">
        <summary className="cursor-pointer list-none px-3 py-2 text-[12px] font-semibold text-muted hover:text-ink">
          Options avancées (facultatif) — type, unité, poids, TVA, emplacement…
        </summary>
        <div className="grid gap-3 border-t border-line p-3 sm:grid-cols-3">
          <label className="field block">
            <span className="label">Type d&apos;article</span>
            <select name="famille" className="input" value={famille} onChange={(e) => setFamille(e.target.value)}>
              {Object.entries(FAMILLES).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="field block">
            <span className="label">Unité de vente</span>
            <select name="unite" className="input" value={unite} onChange={(e) => setUnite(e.target.value)}>
              {Object.entries(UNITES).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="field block">
            <span className="label">Poids au mètre (kg)</span>
            <input name="poidsParMetre" type="number" step="0.0001" min="0" className="input" placeholder="0.0000" />
          </label>
          <label className="field block">
            <span className="label">Prix demi-gros (TND)</span>
            <input name="prixDemiGros" type="number" step="0.001" min="0" className="input" placeholder="automatique" />
          </label>
          <label className="field block">
            <span className="label">Prix gros (TND)</span>
            <input name="prixGros" type="number" step="0.001" min="0" className="input" placeholder="automatique" />
          </label>
          <label className="field block">
            <span className="label">TVA (%)</span>
            <input name="tva" type="number" step="0.01" min="0" className="input" placeholder="taux par défaut" />
          </label>
          <label className="field block">
            <span className="label">Dimension / format</span>
            <input name="dimension" className="input" placeholder="ex. barre 6 m" />
          </label>
          <label className="field block">
            <span className="label">Emplacement</span>
            <input name="emplacement" className="input" placeholder="ex. A-67-03" />
          </label>
          <label className="field block">
            <span className="label">Marque</span>
            <input name="marque" className="input" placeholder="ex. TPR" />
          </label>
        </div>
      </details>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-muted">
          {info.label} · {FAMILLES[famille] ?? famille} · vendu au {UNITE_SHORT[unite] ?? unite}
        </p>
        <button type="submit" className="btn btn-primary btn-lg" disabled={duplicate}>
          Ajouter au stock
        </button>
      </div>
    </form>
  );
}
