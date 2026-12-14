"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { clientSession, nativeFetch, withSessionToken } from "@/lib/session-client";

/**
 * Garde l'utilisateur connecté sur toutes les pages jusqu'à la déconnexion.
 *
 * Le serveur indique d'abord si les cookies de session lui parviennent :
 *  - oui → fonctionnement classique (navigation instantanée), le jeton est
 *          retiré de la barre d'adresse ;
 *  - non → « mode aperçu » : tout passe par des requêtes HTTP classiques, sans
 *          dépendre des cookies, d'en-têtes personnalisés ni du stockage :
 *            · un clic sur un lien charge la page complète avec la session dans l'adresse ;
 *            · un formulaire (ajout au stock, client, document…) est envoyé comme un
 *              formulaire HTML ordinaire, puis la page de résultat est rechargée.
 */
export function SessionKeeper() {
  const pathname = usePathname();
  const searchKey = useSearchParams().toString();
  const [cookieless, setCookieless] = useState<boolean | null>(null);

  useEffect(() => {
    if (!clientSession()?.token) return;
    let cancelled = false;
    nativeFetch()("/api/auth/diagnostic", { credentials: "include", cache: "no-store" })
      .then((res) => res.json())
      .then((json: { data?: { channels?: string[] } }) => {
        if (!cancelled) setCookieless(!(json.data?.channels ?? []).includes("cookie"));
      })
      .catch(() => {
        if (!cancelled) setCookieless(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Synchronise la barre d'adresse à chaque changement de page.
  useEffect(() => {
    if (cookieless === null) return;
    const token = clientSession()?.token;
    if (!token || window.location.pathname === "/login") return;
    const url = new URL(window.location.href);
    const current = url.searchParams.get("s");
    if (cookieless) {
      if (current === token) return;
      url.searchParams.set("s", token);
    } else {
      if (!current) return;
      url.searchParams.delete("s");
    }
    // API d'historique native, prise en charge par le routeur Next.js (sans rechargement).
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [cookieless, pathname, searchKey]);

  useEffect(() => {
    if (cookieless !== true) return;
    const token = clientSession()?.token;
    if (!token) return;
    return installPreviewNavigation(token);
  }, [cookieless]);

  return null;
}

const hasToken = (href: string) => /[?&]s=/.test(href);

/** Mode aperçu (sans cookies) : liens et formulaires en requêtes HTTP classiques. */
function installPreviewNavigation(token: string): () => void {
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = (event.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!anchor) return;
    const href = anchor.getAttribute("href") ?? "";
    if (!href.startsWith("/") || href.startsWith("//")) return;

    // Nouvel onglet, téléchargement, export ou impression : on complète seulement l'adresse.
    if (anchor.target === "_blank" || anchor.hasAttribute("download") || href.startsWith("/api/") || href.startsWith("/print/")) {
      if (!hasToken(href)) anchor.setAttribute("href", withSessionToken(href, token));
      return;
    }

    // Page de l'application : chargement complet avec la session dans l'adresse.
    event.preventDefault();
    event.stopPropagation();
    window.location.assign(hasToken(href) ? href : withSessionToken(href, token));
  };

  const onSubmit = (event: SubmitEvent) => {
    const form = event.target as HTMLFormElement | null;
    if (!form) return;

    // Second passage d'un formulaire déjà préparé : on laisse le navigateur l'envoyer.
    if (form.dataset.cjaNative === "1") {
      event.stopPropagation();
      return;
    }

    // Formulaire d'action serveur (enregistrer, ajouter, valider…) : envoi HTML
    // ordinaire vers la page courante. Aucune requête interne ni en-tête spécial.
    if (form.querySelector('input[type="hidden"][name^="$ACTION_"]')) {
      event.preventDefault();
      event.stopPropagation();
      form.dataset.cjaNative = "1";
      form.setAttribute("action", withSessionToken(`${window.location.pathname}${window.location.search}`, token));
      form.setAttribute("method", "post");
      form.setAttribute("enctype", "multipart/form-data");
      const submitter = event.submitter instanceof HTMLElement ? event.submitter : null;
      // L'envoi est relancé APRÈS le traitement de l'événement en cours : le
      // navigateur ignore toute demande d'envoi faite pendant un envoi (règle HTML).
      window.setTimeout(() => {
        if (typeof form.requestSubmit === "function") {
          form.requestSubmit(submitter && submitter.isConnected ? submitter : null);
        } else {
          form.submit();
        }
      }, 0);
      return;
    }

    // Formulaire classique (recherche, déconnexion…) : il emporte la session.
    const action = form.getAttribute("action") ?? "";
    if (!action.startsWith("/") || action.startsWith("//")) return;
    const method = (form.getAttribute("method") ?? "get").toLowerCase();
    if (method === "get") {
      if (form.querySelector('input[name="s"]')) return;
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = "s";
      input.value = token;
      form.appendChild(input);
    } else if (!hasToken(action)) {
      form.setAttribute("action", withSessionToken(action, token));
    }
  };

  document.addEventListener("click", onClick, true);
  document.addEventListener("submit", onSubmit, true);
  return () => {
    document.removeEventListener("click", onClick, true);
    document.removeEventListener("submit", onSubmit, true);
  };
}
