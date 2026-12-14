/**
 * Paramètres de session partagés par le middleware (Edge), le serveur (Node)
 * et le navigateur. Aucun import serveur ici.
 */
export const SESSION_COOKIE = "cja_session";
export const SESSION_COOKIE_LAX = "cja_session_lax";
export const SESSION_HEADER = "x-cja-session";
export const SESSION_QUERY = "s";
export const SESSION_STORAGE_KEY = "cja_session_token";

const days = Number(process.env.SESSION_TTL_DAYS ?? 7);

/** Durée de vie de la session : 7 jours par défaut (SESSION_TTL_DAYS), jusqu'à déconnexion. */
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * (Number.isFinite(days) && days > 0 ? days : 7);
