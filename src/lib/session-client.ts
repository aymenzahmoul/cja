/* Accès côté navigateur à la session installée par le script d'amorçage. */

export type CjaSession = {
  token: string | null;
  set: (token: string) => void;
  clear: () => void;
};

declare global {
  interface Window {
    __cjaSession?: CjaSession;
    __cjaNativeFetch?: typeof fetch;
  }
}

export function clientSession(): CjaSession | null {
  if (typeof window === "undefined") return null;
  return window.__cjaSession ?? null;
}

/** `fetch` d'origine, sans ajout automatique du jeton (sert aux tests de canaux). */
export function nativeFetch(): typeof fetch {
  return window.__cjaNativeFetch ?? window.fetch.bind(window);
}

/** Ajoute le jeton de session à une adresse interne (navigation complète). */
export function withSessionToken(path: string, token: string): string {
  try {
    const safe = path.startsWith("/") && !path.startsWith("//") ? path : "/";
    // Base = adresse courante (valable même dans un cadre à origine opaque).
    const url = new URL(safe, window.location.href);
    url.searchParams.set("s", token);
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return `/?s=${encodeURIComponent(token)}`;
  }
}
