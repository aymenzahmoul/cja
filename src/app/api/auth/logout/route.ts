import { clearSessionCookie, readSessionToken, revokeSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Déconnexion.
 *  - la session est RÉVOQUÉE côté serveur : son jeton ne peut plus servir, même
 *    s'il reste dans l'historique du navigateur (bouton Précédent, lien copié) ;
 *  - les cookies sont effacés ; /login?ok=deconnexion efface le jeton mémorisé.
 * La redirection est relative : elle reste valable derrière un proxy d'aperçu.
 */
export async function POST(request: Request) {
  const session = await readSessionToken().catch(() => null);
  if (session) await revokeSession(session.raw);
  await clearSessionCookie();

  const wantsHtml = (request.headers.get("accept") ?? "").includes("text/html");
  if (wantsHtml) {
    return new Response(null, {
      status: 303,
      headers: { Location: "/login?ok=deconnexion", "Cache-Control": "no-store" },
    });
  }
  return Response.json(
    { ok: true, apiVersion: "v1", data: { redirect: "/login?ok=deconnexion" }, meta: { loggedOut: true, revoked: Boolean(session) } },
    { headers: { "Cache-Control": "no-store" } },
  );
}
