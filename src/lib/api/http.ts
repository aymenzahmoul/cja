import { ZodError } from "zod";

/* ==========================================================================
   Socle du backend REST — réponses, authentification, pagination, erreurs
   ========================================================================== */

export const API_VERSION = "v1";

export type ApiMeta = Record<string, unknown>;

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": process.env.ERP_API_CORS_ORIGIN ?? "*",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-api-key",
  "Cache-Control": "no-store",
};

export function jsonOk<T>(data: T, meta?: ApiMeta, status = 200) {
  return Response.json({ ok: true, apiVersion: API_VERSION, data, ...(meta ? { meta } : {}) }, { status, headers: CORS_HEADERS });
}

export function jsonError(message: string, status = 400, details?: unknown) {
  return Response.json(
    { ok: false, apiVersion: API_VERSION, error: { status, message, details } },
    { status, headers: CORS_HEADERS },
  );
}

export function preflight() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

/** Vérifie la clé d'API si ERP_API_KEY est configurée dans l'environnement. */
export function checkAuth(request: Request): Response | null {
  const expected = process.env.ERP_API_KEY;
  if (!expected) return null;
  const header = request.headers.get("x-api-key") ?? request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (header && header === expected) return null;
  return jsonError("Clé d'API manquante ou invalide (en-tête x-api-key).", 401);
}

/** Enveloppe un handler : erreurs zod → 422, erreurs métier → 400, autres → 500. */
export async function handle(request: Request, fn: () => Promise<Response>): Promise<Response> {
  if (request.method === "OPTIONS") return preflight();
  const denied = checkAuth(request);
  if (denied) return denied;
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ZodError) {
      return jsonError("Données invalides.", 422, error.issues.map((i) => ({ path: i.path.join("."), message: i.message })));
    }
    const message = error instanceof Error ? error.message : "Erreur interne";
    if (/introuvable|invalide|obligatoire|impossible|inconnu/i.test(message)) return jsonError(message, 400);
    console.error("[api]", message);
    return jsonError("Erreur interne du serveur.", 500);
  }
}

export function pagination(url: URL, defaultLimit = 25, maxLimit = 200) {
  const limit = Math.min(maxLimit, Math.max(1, Number(url.searchParams.get("limit") ?? defaultLimit) || defaultLimit));
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
  return { limit, page, offset: (page - 1) * limit };
}

export function paginate<T>(rows: T[], p: { limit: number; page: number }) {
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / p.limit));
  const data = rows.slice((p.page - 1) * p.limit, p.page * p.limit);
  return { data, meta: { total, page: p.page, pages, limit: p.limit, hasNext: p.page < pages } };
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new Error("Corps de requête JSON invalide.");
  }
}

export function routeId(value: string): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new Error("Identifiant invalide.");
  return id;
}

export function searchTerm(value: string | null): string {
  return (value ?? "").trim().toLowerCase();
}

export function matches(term: string, ...fields: (string | null | undefined)[]) {
  if (!term) return true;
  return fields.filter(Boolean).join(" ").toLowerCase().includes(term);
}

export const API_KEY_CONFIGURED = () => Boolean(process.env.ERP_API_KEY);
