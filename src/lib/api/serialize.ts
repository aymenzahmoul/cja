/* Conversion des colonnes `numeric` (renvoyées en string par pg) vers number. */

const NUMERIC_KEYS = new Set([
  "quantite", "quantiteReservee", "quantiteTheorique", "quantitePhysique", "montant", "ecart",
  "prixAchat", "prixGros", "prixDemiGros", "prixDetail", "prixUnitaire", "prix", "tva",
  "seuilMin", "plafondCredit", "poids", "poidsParMetre", "longueur", "longueurBarre", "largeur",
  "nombre", "remisePct", "remiseGlobalePct", "margeChute", "timbre", "totalHt", "totalTva",
  "totalTtc", "totalPaye", "totalRemise", "totalPoids", "ancienPrix", "nouveauPrix", "tvaDefault",
  "timbreFiscal", "cutWasteMargin",
]);

export function serialize<T>(value: T): T {
  if (Array.isArray(value)) return value.map((v) => serialize(v)) as unknown as T;
  if (value instanceof Date) return value.toISOString() as unknown as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (typeof v === "string" && NUMERIC_KEYS.has(k) && /^-?\d+(\.\d+)?$/.test(v)) {
        out[k] = Number(v);
      } else {
        out[k] = serialize(v);
      }
    }
    return out as unknown as T;
  }
  return value;
}

export function round3(v: number) {
  return Math.round((v + Number.EPSILON) * 1000) / 1000;
}
