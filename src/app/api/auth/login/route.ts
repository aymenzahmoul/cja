import { authenticate, createSessionToken, setSessionCookie } from "@/lib/auth";
import { ensureAuthSchema } from "@/lib/auth-schema";
import { handle, jsonError, jsonOk, preflight, readJson } from "@/lib/api/http";

export const dynamic = "force-dynamic";

/**
 * Connexion utilisée par le formulaire de /login.
 * Renvoie une réponse JSON puis le client effectue une navigation COMPLÈTE
 * (window.location) : la connexion ne dépend donc ni des bundles RSC, ni de
 * l'état du cache client — un rechargement du serveur ne casse plus la session.
 */
export async function POST(request: Request) {
  return handle(request, async () => {
    await ensureAuthSchema();
    const body = (await readJson(request)) as { email?: string; password?: string; next?: string };
    const email = String(body.email ?? "").trim();
    const password = String(body.password ?? "");
    const next = String(body.next ?? "/");
    if (!email || !password) return jsonError("Renseignez votre e-mail et votre mot de passe.", 400);

    const result = await authenticate(email, password);
    if ("error" in result) return jsonError(String(result.error), 401);

    const token = await createSessionToken(result.user.id, result.user.role);
    await setSessionCookie(token);
    const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
    const withToken = `${safeNext}${safeNext.includes("?") ? "&" : "?"}s=${encodeURIComponent(token)}`;
    return jsonOk(
      {
        redirect: safeNext,
        // Repli si le navigateur refuse les cookies (iframe tierce) : la session
        // voyage dans l'URL, le middleware la reconnaît et la maintient.
        redirectWithToken: withToken,
        token,
        user: { id: result.user.id, nom: result.user.nom, role: result.user.role },
      },
      { authenticated: true },
    );
  });
}

export function OPTIONS() {
  return preflight();
}
