/**
 * Script exécuté dans le <head>, AVANT le chargement de l'application.
 *
 * Rôle : garder l'utilisateur connecté même si le navigateur refuse les cookies
 * (cadre d'aperçu, réglage strict).
 *  1. récupère le jeton de session (URL `?s=`, sessionStorage, localStorage, window.name) ;
 *  2. le mémorise sur tous les supports disponibles ;
 *  3. intercepte `fetch` pour joindre le jeton à toutes les requêtes internes :
 *     - en-tête `x-cja-session` (navigation entre pages, Server Actions, API) ;
 *     - paramètre `?s=` pour les appels `/api/…` (si un proxy retire les en-têtes).
 * Après une déconnexion (`/login?ok=deconnexion`), le jeton est effacé.
 */
export const SESSION_BOOTSTRAP_SCRIPT = `(function () {
  var KEY = "cja_session_token";
  var PREFIX = "cja:";
  function read() {
    var t = null;
    try { t = window.sessionStorage.getItem(KEY); } catch (e) {}
    if (!t) { try { t = window.localStorage.getItem(KEY); } catch (e) {} }
    if (!t) { try { if ((window.name || "").indexOf(PREFIX) === 0) t = window.name.slice(PREFIX.length); } catch (e) {} }
    return t || null;
  }
  function write(t) {
    try { window.sessionStorage.setItem(KEY, t); } catch (e) {}
    try { window.localStorage.setItem(KEY, t); } catch (e) {}
    try { window.name = PREFIX + t; } catch (e) {}
  }
  function clear() {
    try { window.sessionStorage.removeItem(KEY); } catch (e) {}
    try { window.localStorage.removeItem(KEY); } catch (e) {}
    try { if ((window.name || "").indexOf(PREFIX) === 0) window.name = ""; } catch (e) {}
  }
  var token = null;
  var loggedOut = false;
  try {
    var params = new URLSearchParams(window.location.search);
    token = params.get("s");
    loggedOut = window.location.pathname === "/login" && params.get("ok") === "deconnexion";
  } catch (e) {}
  if (loggedOut) { clear(); token = null; }
  else if (token) { write(token); }
  else { token = read(); }

  var session = {
    token: token,
    set: function (t) { session.token = t; write(t); },
    clear: function () { session.token = null; clear(); }
  };
  window.__cjaSession = session;

  if (typeof window.fetch !== "function") return;
  var nativeFetch = window.fetch.bind(window);
  window.__cjaNativeFetch = nativeFetch;
  window.fetch = function (input, init) {
    var t = session.token;
    if (!t) return nativeFetch(input, init);
    try {
      var raw = typeof input === "string" ? input : (input && input.url) ? input.url : String(input);
      var url = new URL(raw, window.location.href);
      if (url.origin !== window.location.origin) return nativeFetch(input, init);
      var source = (init && init.headers) || (input && typeof input === "object" && input.headers) || undefined;
      var headers = new Headers(source);
      if (!headers.has("x-cja-session")) headers.set("x-cja-session", t);
      var next = {};
      if (init) { for (var k in init) { if (Object.prototype.hasOwnProperty.call(init, k)) next[k] = init[k]; } }
      next.headers = headers;
      var target = input;
      var simple = typeof input === "string" || (typeof URL !== "undefined" && input instanceof URL);
      if (simple && url.pathname.indexOf("/api/") === 0 && !url.searchParams.get("s")) {
        url.searchParams.set("s", t);
        target = url.toString();
      }
      return nativeFetch(target, next);
    } catch (e) {
      return nativeFetch(input, init);
    }
  };
})();`;
