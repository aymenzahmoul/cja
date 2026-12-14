import { getSessionUser } from "@/lib/auth";
import { handle, jsonError, jsonOk, readJson } from "@/lib/api/http";

export const dynamic = "force-dynamic";

/**
 * Réinitialisation des données (administrateur uniquement).
 *  - mode "demo" : efface tout et recharge le catalogue par séries ;
 *  - mode "vide" : efface tout, base prête pour la saisie des données réelles.
 * Les comptes utilisateurs et les paramètres de la société sont conservés.
 */
export async function POST(request: Request) {
  return handle(request, async () => {
    if (!process.env.ERP_API_KEY) {
      const user = await getSessionUser();
      if (!user) return jsonError("Authentification requise.", 401);
      if (user.role !== "admin") return jsonError("Réservé à l'administrateur.", 403);
    }
    const body = (await readJson(request)) as { mode?: string };
    const { clearAllData, seedDemoData } = await import("@/lib/seed");
    if (body.mode === "vide") {
      await clearAllData();
      return jsonOk({ mode: "vide" });
    }
    const report = await seedDemoData();
    return jsonOk({ mode: "demo", ...report });
  });
}
