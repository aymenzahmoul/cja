import { NextResponse, type NextRequest } from "next/server";
import { can, permissionForPath } from "./lib/rbac";
import {
  SESSION_COOKIE,
  SESSION_COOKIE_LAX,
  SESSION_HEADER,
  SESSION_QUERY,
  SESSION_TTL_SECONDS,
} from "./lib/session-config";

const PUBLIC_PREFIXES = [
  "/print",
  "/_next",
  "/brand",
  "/series",
  "/favicon",
  "/icon",
  "/apple-icon",
  "/robots.txt",
  "/sitemap.xml",
  "/manifest.webmanifest",
];

type Source = "cookie" | "header" | "query" | "referer";
type Session = { token: string; role: string; source: Source };

let cachedKey: Promise<CryptoKey> | null = null;
let cachedSecret = "";

function hmacKey(secret: string) {
  if (!cachedKey || cachedSecret !== secret) {
    cachedSecret = secret;
    cachedKey = crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
      "sign",
      "verify",
    ]);
  }
  return cachedKey;
}

function base64UrlToBytes(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function validToken(token: string | undefined | null, secret: string) {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 4) return false;
  const [id, role, exp, signature] = parts;
  if (Number(exp) * 1000 < Date.now()) return false;
  try {
    const data = new TextEncoder().encode(`${id}.${role}.${exp}`);
    return await crypto.subtle.verify("HMAC", await hmacKey(secret), base64UrlToBytes(signature), data);
  } catch {
    return false;
  }
}

function tokenFromReferer(referer: string | null): string | null {
  if (!referer) return null;
  try {
    return new URL(referer).searchParams.get(SESSION_QUERY);
  } catch {
    return null;
  }
}

/**
 * La session est acceptée par quatre canaux indépendants, pour rester connecté
 * quel que soit ce que le navigateur ou un proxy d'aperçu laisse passer :
 *  1. cookies ;
 *  2. en-tête `x-cja-session` (joint par le navigateur aux requêtes internes) ;
 *  3. adresse de la page (`?s=`) ;
 *  4. adresse de la page précédente (en-tête standard `Referer`).
 */
async function resolveSession(request: NextRequest, secret: string) {
  const candidates: [Source, string | null | undefined][] = [
    ["cookie", request.cookies.get(SESSION_COOKIE)?.value],
    ["cookie", request.cookies.get(SESSION_COOKIE_LAX)?.value],
    ["header", request.headers.get(SESSION_HEADER)],
    ["query", request.nextUrl.searchParams.get(SESSION_QUERY)],
    ["referer", tokenFromReferer(request.headers.get("referer"))],
  ];
  const channels: Source[] = [];
  let session: Session | null = null;
  for (const [source, value] of candidates) {
    if (!value || !(await validToken(value, secret))) continue;
    if (!channels.includes(source)) channels.push(source);
    if (!session) session = { token: value, role: value.split(".")[1] ?? "", source };
  }
  return { session, channels };
}

function setSessionCookies(response: NextResponse, token: string) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    sameSite: "none",
    secure: true,
    partitioned: true,
  });
  response.cookies.set(SESSION_COOKIE_LAX, token, {
    httpOnly: true,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    sameSite: "lax",
    secure: false,
  });
}

export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const secret = process.env.AUTH_SECRET ?? "cja-erp-dev-secret-change-me";
  const { session, channels } = await resolveSession(request, secret);

  // Le jeton validé (et les canaux qui l'ont transporté) est transmis au serveur.
  const forwarded = new Headers(request.headers);
  forwarded.set(SESSION_HEADER, session?.token ?? "");
  forwarded.set("x-cja-source", session?.source ?? "none");
  forwarded.set("x-cja-channels", channels.join(","));
  forwarded.set("x-cja-url", request.nextUrl.toString());

  const pass = () => {
    const response = NextResponse.next({ request: { headers: forwarded } });
    if (session?.source === "query") setSessionCookies(response, session.token);
    return response;
  };

  // Chargement complet d'une page (et non une requête interne de l'application).
  const isDocument =
    request.method === "GET" &&
    (request.headers.get("accept") ?? "").includes("text/html") &&
    !request.headers.has("rsc") &&
    !request.headers.has("next-action");
  const carriesInUrl = session?.source === "query" || session?.source === "referer";

  // Les routes API gèrent elles-mêmes l'authentification (pas de redirection).
  if (pathname.startsWith("/api")) return pass();

  // /login : une session valide entre directement dans l'espace, sauf visite
  // volontaire (?ok= après déconnexion ou changement de compte, ?err=).
  if (pathname === "/login") {
    const leaving = searchParams.has("ok") || searchParams.has("err");
    if (session && !leaving) {
      const target = searchParams.get("next");
      const safe = target && target.startsWith("/") && !target.startsWith("//") && !target.startsWith("/login") ? target : "/";
      const [pathPart, queryPart = ""] = safe.split("#")[0].split("?");
      const params = new URLSearchParams(queryPart);
      if (carriesInUrl) params.set(SESSION_QUERY, session.token);
      const url = request.nextUrl.clone();
      url.pathname = pathPart || "/";
      url.search = params.toString() ? `?${params.toString()}` : "";
      return NextResponse.redirect(url);
    }
    return pass();
  }

  if (PUBLIC_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix))) return pass();

  const embed = searchParams.get("embed") === "true";

  if (!session) {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete(SESSION_QUERY);
    nextParams.delete("_rsc");
    const nextSearch = nextParams.toString();
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(`${pathname}${nextSearch ? `?${nextSearch}` : ""}`)}${embed ? "&embed=true" : ""}`;
    return NextResponse.redirect(url);
  }

  // Autorisation par rôle : refus immédiat avant tout rendu.
  const required = permissionForPath(pathname);
  if (required && !can(session.role, required)) {
    const url = request.nextUrl.clone();
    url.pathname = "/acces-refuse";
    const keepToken = carriesInUrl ? `&${SESSION_QUERY}=${encodeURIComponent(session.token)}` : "";
    url.search = `?module=${encodeURIComponent(required)}&from=${encodeURIComponent(pathname)}${embed ? "&embed=true" : ""}${keepToken}`;
    return NextResponse.redirect(url);
  }

  // Page ouverte depuis une page connectée, sans jeton dans sa propre adresse :
  // on l'y remet, pour que la page suivante puisse à son tour rester connectée.
  if (session.source === "referer" && isDocument) {
    const url = request.nextUrl.clone();
    url.searchParams.set(SESSION_QUERY, session.token);
    return NextResponse.redirect(url);
  }

  return pass();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
