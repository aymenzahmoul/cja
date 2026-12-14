"use server";

import { db } from "@/db";
import { users } from "@/db/schema";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import {
  authenticate,
  clearSessionCookie,
  createSessionToken,
  hashPassword,
  requirePermission,
  setSessionCookie,
} from "./auth";
import { ROLES } from "./rbac";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function loginAction(fd: FormData) {
  const email = str(fd, "email");
  const password = String(fd.get("password") ?? "");
  const next = str(fd, "next") || "/";
  if (!email || !password) redirect("/login?err=champs");
  const result = await authenticate(email, password).catch((error) => {
    console.error("[login]", error);
    return { error: "base" } as const;
  });
  if ("error" in result && result.error === "base") redirect("/login?err=base");
  if ("error" in result || !("user" in result)) redirect("/login?err=identifiants");
  const token = await createSessionToken(result.user.id, result.user.role);
  await setSessionCookie(token);
  revalidatePath("/");
  redirect(next.startsWith("/") ? next : "/");
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/login?ok=deconnexion");
}

export async function saveUserAction(fd: FormData) {
  await requirePermission("utilisateurs");
  const id = Number(fd.get("id") ?? 0) || null;
  const nom = str(fd, "nom");
  const email = str(fd, "email").toLowerCase();
  const role = str(fd, "role");
  const password = String(fd.get("password") ?? "");
  const actif = fd.get("actif") === "on";
  if (!nom || !email) redirect("/utilisateurs?err=champs");
  if (!ROLES.includes(role as (typeof ROLES)[number])) redirect("/utilisateurs?err=role");
  const initials = nom.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();

  if (id) {
    const patch: Record<string, unknown> = { nom, email, role, actif, initials, telephone: str(fd, "telephone") || null };
    if (password) {
      if (password.length < 8) redirect("/utilisateurs?err=motdepasse");
      patch.passwordHash = hashPassword(password);
    }
    await db.update(users).set(patch).where(eq(users.id, id));
  } else {
    if (password.length < 8) redirect("/utilisateurs?err=motdepasse");
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing.length) redirect("/utilisateurs?err=doublon");
    await db.insert(users).values({
      nom,
      email,
      role,
      actif,
      initials,
      telephone: str(fd, "telephone") || null,
      passwordHash: hashPassword(password),
    });
  }
  revalidatePath("/utilisateurs");
  redirect("/utilisateurs?ok=1");
}

export async function toggleUserAction(fd: FormData) {
  await requirePermission("utilisateurs");
  const id = Number(fd.get("id") ?? 0);
  const actif = fd.get("actif") === "1";
  if (!id) redirect("/utilisateurs?err=champs");
  await db.update(users).set({ actif }).where(eq(users.id, id));
  revalidatePath("/utilisateurs");
  redirect("/utilisateurs?ok=1");
}


/** Crée (idempotent) un compte actif pour chaque rôle manquant — réservé admin. */
export async function ensureRoleAccountsAction() {
  await requirePermission("utilisateurs");
  const { ensureRoleAccounts } = await import("./auth-schema");
  const created = await ensureRoleAccounts();
  revalidatePath("/utilisateurs");
  redirect(`/utilisateurs?ok=comptes&created=${created}`);
}
