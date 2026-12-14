import { getSessionUser } from "@/lib/auth";
import { handle, jsonError, jsonOk } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { ROLE_LABELS, permissionsOf, type Role } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const user = await getSessionUser();
    if (!user) return jsonError("Session absente ou expirée.", 401);
    return jsonOk(
      serialize({
        id: user.id,
        nom: user.nom,
        email: user.email,
        role: user.role,
        roleLabel: ROLE_LABELS[user.role as Role] ?? user.role,
        initials: user.initials,
        dernierAcces: user.dernierAcces,
        permissions: permissionsOf(user.role),
      }),
    );
  });
}
