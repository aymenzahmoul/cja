import "server-only";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { users, type User } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import type { Permission } from "./rbac";
import { SESSION_TTL_SECONDS } from "./session-config";

/* --------------------------------- Cookies -------------------------------- */

/** SameSite=None; Secure; Partitioned — indispensable dans un iframe cross-site (aperçu). */
export const SESSION_COOKIE = "cja_session";
/** SameSite=Lax — indispensable en HTTP local, où le navigateur refuse un cookie Secure. */
export const SESSION_COOKIE_LAX = "cja_session_lax";
/** Cookie témoin non-HttpOnly : permet au client de détecter un blocage des cookies. */
export const PROBE_COOKIE = "cja_probe";
/**
 * Session sans cookie : jeton transmis par l'URL (`?s=`) puis par cet en-tête,
 * injecté par le middleware. Indispensable dans un iframe qui bloque les
 * cookies tiers (aperçus) — la connexion fonctionne alors quand même.
 */
export const SESSION_HEADER = "x-cja-session";
export const SESSION_COOKIES = [SESSION_COOKIE, SESSION_COOKIE_LAX];


export function authSecret() {
  return process.env.AUTH_SECRET ?? "cja-erp-dev-secret-change-me";
}

/**
 * Cookies de session — émission systématique de DEUX variantes, indépendante
 * du protocole détecté (les proxys d'aperçu masquent souvent le vrai schéma) :
 *
 *  1. `cja_session`     : SameSite=None; Secure; Partitioned
 *     → indispensable dans un iframe cross-site servi en HTTPS (aperçu cloud).
 *     → rejeté par le navigateur en HTTP : sans effet, l'autre cookie prend le relais.
 *  2. `cja_session_lax` : SameSite=Lax, sans Secure
 *     → accepté en HTTP local (localhost, réseau CJA) comme en HTTPS top-level.
 *
 * Le serveur accepte le premier cookie valide trouvé, quel qu'il soit.
 */
const PROBE_OPTIONS = { httpOnly: false, path: "/", sameSite: "lax" as const, secure: false };

function sessionCookieVariants(maxAge: number) {
  return [
    {
      name: SESSION_COOKIE,
      options: { httpOnly: true, path: "/", maxAge, sameSite: "none" as const, secure: true, partitioned: true },
    },
    {
      name: SESSION_COOKIE_LAX,
      options: { httpOnly: true, path: "/", maxAge, sameSite: "lax" as const, secure: false },
    },
  ];
}

/* ------------------------------- Mots de passe ---------------------------- */

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

/* --------------------------------- Session -------------------------------- */

function base64url(bytes: Uint8Array) {
  return Buffer.from(bytes).toString("base64url");
}

async function hmac(message: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(authSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return base64url(new Uint8Array(signature));
}

export async function createSessionToken(userId: number, role: string) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = `${userId}.${role}.${exp}`;
  return `${payload}.${await hmac(payload)}`;
}

export type SessionPayload = { userId: number; role: string; exp: number; raw: string };

export async function verifySessionToken(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [id, role, exp, signature] = parts;
  const expected = await hmac(`${id}.${role}.${exp}`);
  if (expected.length !== signature.length) return null;
  let ok = true;
  for (let i = 0; i < expected.length; i++) ok = ok && expected[i] === signature[i];
  if (!ok) return null;
  if (Number(exp) * 1000 < Date.now()) return null;
  return { userId: Number(id), role, exp: Number(exp), raw: token };
}

export async function setSessionCookie(token: string) {
  const store = await cookies();
  for (const variant of sessionCookieVariants(SESSION_TTL_SECONDS)) {
    store.set(variant.name, token, variant.options);
  }
  // Témoin lisible par le navigateur : si absent, les cookies sont bloqués.
  store.set(PROBE_COOKIE, "1", { ...PROBE_OPTIONS, maxAge: SESSION_TTL_SECONDS });
}

/**
 * Déconnexion : chaque cookie est supprimé avec les MÊMES attributs que ceux
 * utilisés à l'émission (Secure/Partitioned inclus), sinon le navigateur refuse
 * la suppression et la session survit.
 */
export async function clearSessionCookie() {
  const store = await cookies();
  for (const variant of sessionCookieVariants(0)) {
    store.set(variant.name, "", { ...variant.options, maxAge: 0, expires: new Date(0) });
  }
  store.set(PROBE_COOKIE, "", { ...PROBE_OPTIONS, maxAge: 0, expires: new Date(0) });
}

/**
 * Lit la session :
 *  1. cookies (`cja_session` puis `cja_session_lax`) ;
 *  2. à défaut, en-tête `x-cja-session` injecté par le middleware à partir de `?s=`.
 * Le second canal garantit la connexion lorsque le navigateur bloque les cookies.
 */
export async function readSessionToken(): Promise<SessionPayload | null> {
  const store = await cookies();
  for (const name of SESSION_COOKIES) {
    const payload = await verifySessionToken(store.get(name)?.value);
    if (payload) return payload;
  }
  const h = await headers();
  const fromHeader = await verifySessionToken(h.get(SESSION_HEADER));
  if (fromHeader) return fromHeader;
  // Dernier recours : jeton présent dans l'URL de la requête courante.
  const url = h.get("x-cja-url");
  if (url) {
    try {
      const parsed = new URL(url, "http://localhost");
      const fromQuery = await verifySessionToken(parsed.searchParams.get("s"));
      if (fromQuery) return fromQuery;
    } catch {
      /* URL non exploitable */
    }
  }
  return null;
}

/** Jeton révoqué par une déconnexion ? (tolérant : table absente = non révoqué) */
async function isRevoked(signature: string): Promise<boolean> {
  if (!signature) return false;
  try {
    const result = await db.execute<{ n: string }>(
      sql`select count(*)::text as n from revoked_sessions where signature = ${signature}`,
    );
    return Number(result.rows?.[0]?.n ?? 0) > 0;
  } catch {
    return false;
  }
}

/** Déconnexion côté serveur : le jeton ne peut plus être réutilisé. */
export async function revokeSession(token: string): Promise<void> {
  const signature = token.split(".")[3];
  if (!signature) return;
  try {
    await db.execute(
      sql`create table if not exists revoked_sessions (signature text primary key, revoked_at timestamp with time zone not null default now())`,
    );
    await db.execute(sql`insert into revoked_sessions (signature) values (${signature}) on conflict (signature) do nothing`);
  } catch (error) {
    console.error("[auth] révocation de session impossible :", error);
  }
}

/** Utilisateur de la requête courante (une seule lecture en base par requête). */
export const getSessionUser = cache(async (): Promise<User | null> => {
  const payload = await readSessionToken();
  if (!payload) return null;
  try {
    if (await isRevoked(payload.raw.split(".")[3] ?? "")) return null;
    const rows = await db.select().from(users).where(eq(users.id, payload.userId)).limit(1);
    const user = rows[0];
    if (!user || !user.actif) return null;
    return user;
  } catch (error) {
    console.error("[auth] lecture de session impossible :", error);
    return null;
  }
});

export async function requireUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect("/login?err=session");
  return user;
}

export async function requirePermission(permission: Permission): Promise<User> {
  const user = await requireUser();
  const { can } = await import("./rbac");
  if (!can(user.role, permission)) redirect(`/?err=acces&from=${permission}`);
  return user;
}

/* ------------------------------ Authentification -------------------------- */

/**
 * Vérifie les identifiants.
 * Auto-répare au passage le schéma d'authentification (base réinitialisée) et
 * ne lève jamais d'exception SQL : renvoie un message d'erreur exploitable.
 */
export async function authenticate(email: string, password: string): Promise<{ user: User } | { error: string }> {
  try {
    const { ensureAuthSchema } = await import("./auth-schema");
    await ensureAuthSchema();
  } catch (error) {
    console.error("[auth] initialisation du schéma impossible :", error);
    return { error: "Base de données indisponible. Vérifiez la connexion PostgreSQL puis réessayez." };
  }
  const rows = await db
    .select()
    .from(users)
    .where(sql`lower(${users.email}) = ${email.trim().toLowerCase()}`)
    .limit(1);
  const user = rows[0];
  if (!user || !user.actif) return { error: "Identifiants incorrects ou compte désactivé." };
  if (!verifyPassword(password, user.passwordHash)) return { error: "Identifiants incorrects." };
  await db.update(users).set({ dernierAcces: new Date() }).where(eq(users.id, user.id));
  return { user };
}
