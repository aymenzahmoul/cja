"use client";

import { useEffect, useState } from "react";

/**
 * Détecte un blocage des cookies de session (iframe cross-site, réglage
 * navigateur, mode navigation privée strict) et propose une sortie de secours :
 * ouverture de l'ERP en plein écran, où le cookie Lax est accepté.
 */
export function CookieGuard() {
  const [blocked, setBlocked] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [embed, setEmbed] = useState(false);

  useEffect(() => {
    const hasProbe = document.cookie.split(";").some((c) => c.trim().startsWith("cja_probe="));
    if (!hasProbe) setBlocked(true);
    try {
      const params = new URLSearchParams(window.location.search);
      setEmbed(params.get("embed") === "true" || window.self !== window.top);
    } catch {
      setEmbed(false);
    }
  }, []);

  if (!blocked || dismissed) return null;

  return (
    <div className="no-print fixed bottom-4 left-4 z-[70] w-full max-w-md">
      <div className="rounded-xl border border-warning-200 bg-warning-50 p-3.5 text-[12px] text-warning-700" style={{ boxShadow: "var(--shadow-lg)" }}>
        <div className="flex items-start justify-between gap-2">
          <b>Aperçu dans un cadre : cookies de session bloqués</b>
          <button type="button" onClick={() => setDismissed(true)} aria-label="Masquer" className="text-[12px] text-warning-700/70 hover:text-warning-700">
            ✕
          </button>
        </div>
        <p className="mt-1 leading-snug">
          {embed
            ? "Le cadre d'aperçu bloque le cookie témoin. La session principale (cookies SameSite=None; Secure) reste active ; en cas de déconnexion, ouvrez l'ERP dans un onglet dédié."
            : "Votre navigateur n'enregistre pas le cookie de session (navigation privée stricte ou réglage de sécurité). Autorisez les cookies pour ce site."}
        </p>
        <button
          type="button"
          onClick={() => window.open(window.location.href, "_blank", "noopener")}
          className="mt-2 w-full rounded-md bg-warning-600 px-2 py-1.5 text-[11.5px] font-semibold text-white hover:brightness-95"
        >
          Ouvrir dans un nouvel onglet
        </button>
      </div>
    </div>
  );
}
