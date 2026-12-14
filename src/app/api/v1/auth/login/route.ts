import { authenticate, createSessionToken, setSessionCookie } from "@/lib/auth";
import { ensureAuthSchema } from "@/lib/auth-schema";
import { handle, jsonError, jsonOk, readJson } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { z } from "zod";

export const dynamic = "force-dynamic";

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

/** Authentification API : renvoie l'utilisateur et pose le cookie de session CJA ERP. */
export async function POST(request: Request) {
  return handle(request, async () => {
    await ensureAuthSchema();
    const { email, password } = loginSchema.parse(await readJson(request));
    const result = await authenticate(email, password);
    if ("error" in result) return jsonError(String(result.error), 401);
    const token = await createSessionToken(result.user.id, result.user.role);
    await setSessionCookie(token);
    return jsonOk(serialize({ id: result.user.id, nom: result.user.nom, email: result.user.email, role: result.user.role }), {
      authenticated: true,
      expiresInSeconds: 43200,
    });
  });
}
