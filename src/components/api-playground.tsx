"use client";

import { useState } from "react";

const ENDPOINTS = [
  "/api/v1",
  "/api/v1/system/info",
  "/api/v1/clients?limit=3",
  "/api/v1/clients/1",
  "/api/v1/suppliers?limit=3",
  "/api/v1/articles?limit=3&lowStock=1",
  "/api/v1/stock?alertes=1",
  "/api/v1/stock/movements?limit=3",
  "/api/v1/documents?type=facture&limit=3",
  "/api/v1/documents/6",
  "/api/v1/payments?limit=3",
  "/api/v1/receivables",
  "/api/v1/cut-orders?limit=3",
  "/api/v1/analytics",
  "/api/v1/dashboard",
  "/api/v1/settings",
  "/api/v1/inventory",
];

export function ApiPlayground() {
  const [path, setPath] = useState(ENDPOINTS[0]);
  const [result, setResult] = useState<string>("");
  const [status, setStatus] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  async function run() {
    setLoading(true);
    setResult("");
    setStatus(null);
    try {
      const started = performance.now();
      const res = await fetch(path, { headers: { Accept: "application/json" } });
      const json = await res.json();
      const elapsed = Math.round(performance.now() - started);
      setStatus(res.status);
      setResult(`// ${res.status} ${res.statusText} · ${elapsed} ms\n${JSON.stringify(json, null, 2).slice(0, 24000)}`);
    } catch (error) {
      setStatus(0);
      setResult(`// Échec de la requête\n${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className="field min-w-[220px] flex-1">
          <span className="label">Endpoint GET</span>
          <select className="input mono" value={path} onChange={(e) => setPath(e.target.value)}>
            {ENDPOINTS.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={run} className="btn btn-primary" disabled={loading}>
          {loading ? "Exécution…" : "Exécuter la requête"}
        </button>
      </div>
      <div className="flex items-center gap-2 text-[11px] text-muted">
        <span className={`dot ${status === null ? "bg-slate-400" : status >= 200 && status < 300 ? "bg-success-500" : "bg-danger-500"}`} />
        {status === null ? "Aucune requête exécutée" : `HTTP ${status}`}
        <span className="mono">GET {path}</span>
      </div>
      {result ? (
        <pre className="code-block max-h-[420px] overflow-y-auto whitespace-pre">{result}</pre>
      ) : (
        <div className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-[12px] text-muted">
          Sélectionnez un endpoint et lancez la requête : la réponse JSON réelle de votre backend s&apos;affichera ici.
        </div>
      )}
    </div>
  );
}
