import { headers } from "next/headers";

export const dynamic = "force-dynamic";

/**
 * Diagnostic de session : indique par quels canaux le serveur a reçu une
 * session valide pour CETTE requête (cookie, en-tête, adresse, page précédente).
 * Ne renvoie aucune donnée sensible.
 */
export async function GET() {
  const h = await headers();
  const channels = (h.get("x-cja-channels") ?? "").split(",").filter(Boolean);
  return Response.json(
    {
      ok: true,
      apiVersion: "v1",
      data: { authenticated: channels.length > 0, source: h.get("x-cja-source") ?? "none", channels },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
