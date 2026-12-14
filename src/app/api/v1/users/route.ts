import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword } from "@/lib/auth";
import { handle, jsonError, jsonOk, readJson } from "@/lib/api/http";
import { getSessionUser } from "@/lib/auth";
import { serialize } from "@/lib/api/serialize";
import { ROLE_PERMISSIONS, ROLES, type Role } from "@/lib/rbac";
import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";

export const dynamic = "force-dynamic";

export const userSchema = z.object({
  nom: z.string().trim().min(2),
  email: z.string().trim().email(),
  password: z.string().min(8, "8 caractères minimum"),
  role: z.enum(ROLES),
  telephone: z.string().trim().optional().nullable(),
  actif: z.coerce.boolean().default(true),
});

async function guard(): Promise<Response | null> {
  if (process.env.ERP_API_KEY) return null;
  const user = await getSessionUser();
  if (!user) return jsonError("Authentification requise (session ou clé d'API).", 401);
  if (user.role !== "admin") return jsonError("Accès réservé à l'administrateur.", 403);
  return null;
}

export async function GET(request: Request) {
  const denied = await guard();
  if (denied) return denied;
  return handle(request, async () => {
    const rows = await db.select().from(users).orderBy(asc(users.nom));
    return jsonOk(
      serialize(
        rows.map((u) => ({
          id: u.id,
          nom: u.nom,
          email: u.email,
          role: u.role,
          roleLabel: u.role,
          telephone: u.telephone,
          initials: u.initials,
          actif: u.actif,
          dernierAcces: u.dernierAcces,
          permissions: ROLE_PERMISSIONS[u.role as Role] ?? [],
        })),
      ),
      { total: rows.length, roles: ROLES },
    );
  });
}

export async function POST(request: Request) {
  const deniedPost = await guard();
  if (deniedPost) return deniedPost;
  return handle(request, async () => {
    const payload = userSchema.parse(await readJson(request));
    const existing = await db.select({ id: users.id }).from(users).where(sql`lower(${users.email}) = ${payload.email.toLowerCase()}`).limit(1);
    if (existing.length) return jsonError("Un utilisateur utilise déjà cet e-mail.", 409);
    const initials = payload.nom.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
    const rows = await db
      .insert(users)
      .values({
        nom: payload.nom,
        email: payload.email.toLowerCase(),
        passwordHash: hashPassword(payload.password),
        role: payload.role,
        telephone: payload.telephone ?? null,
        initials,
        actif: payload.actif,
      })
      .returning();
    const { passwordHash: _hash, ...safe } = rows[0];
    void _hash;
    return jsonOk(serialize(safe), { created: true }, 201);
  });
}

export async function PATCH(request: Request) {
  const deniedPatch = await guard();
  if (deniedPatch) return deniedPatch;
  return handle(request, async () => {
    const body = await readJson(request);
    const id = Number((body as { id?: number }).id ?? 0);
    if (!id) return jsonError("Identifiant requis.", 400);
    const payload = userSchema.partial().parse(body);
    const patch: Record<string, unknown> = {};
    if (payload.nom) patch.nom = payload.nom;
    if (payload.email) patch.email = payload.email.toLowerCase();
    if (payload.role) patch.role = payload.role;
    if (payload.telephone !== undefined) patch.telephone = payload.telephone;
    if (payload.actif !== undefined) patch.actif = payload.actif;
    if (payload.password) patch.passwordHash = hashPassword(payload.password);
    if (!Object.keys(patch).length) return jsonError("Aucun champ à mettre à jour.", 400);
    const rows = await db.update(users).set(patch).where(eq(users.id, id)).returning();
    if (!rows.length) return jsonError("Utilisateur introuvable.", 404);
    const { passwordHash: _hash, ...safe } = rows[0];
    void _hash;
    return jsonOk(serialize(safe));
  });
}
