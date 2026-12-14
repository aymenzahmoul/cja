import "server-only";
import { db } from "@/db";
import { users } from "@/db/schema";
import { randomBytes, scryptSync } from "node:crypto";
import { sql } from "drizzle-orm";

/* ==========================================================================
   Auto-réparation du schéma d'authentification
   --------------------------------------------------------------------------
   Objectif : l'ERP doit rester utilisable même si la base a été réinitialisée
   (nouvel environnement, restauration partielle, migration non appliquée).
   Ce module crée les tables `users` / `cash_sessions` si elles manquent, puis
   amorce les comptes CJA si la table est vide. Idempotent, sans effet si tout
   est déjà en place.
   ========================================================================== */

const DEMO_PASSWORD = process.env.SEED_PASSWORD ?? "Cja@2026";

/** Hachage scrypt local (évite un cycle d'import avec lib/auth). */
function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`;
}

export type DemoAccount = { nom: string; email: string; role: string; telephone: string; label: string };

/**
 * Comptes de démonstration : 2 comptes par rôle, soit 14 comptes couvrant
 * l'intégralité des 7 rôles CJA (administrateur, commercial, magasinier,
 * vendeur, caissier, comptable, achats).
 */
export const DEMO_USERS: DemoAccount[] = [
  { nom: "Direction CJA", email: "admin@cja.com.tn", role: "admin", telephone: "+216 75 668 326", label: "Administrateur — direction" },
  { nom: "Salma Khemiri", email: "admin2@cja.com.tn", role: "admin", telephone: "+216 75 668 327", label: "Administrateur — adjoint" },
  { nom: "Ahmed Ben Salah", email: "commercial@cja.com.tn", role: "responsable_commercial", telephone: "+216 98 100 210", label: "Responsable commercial" },
  { nom: "Ines Mabrouk", email: "commercial2@cja.com.tn", role: "responsable_commercial", telephone: "+216 98 100 211", label: "Commerciale — devis & clients" },
  { nom: "Ridha Khlifi", email: "magasinier@cja.com.tn", role: "magasinier", telephone: "+216 97 220 114", label: "Magasinier — entrepôt" },
  { nom: "Walid Sassi", email: "magasinier2@cja.com.tn", role: "magasinier", telephone: "+216 97 220 115", label: "Magasinier — atelier découpe" },
  { nom: "Sami Trabelsi", email: "vendeur@cja.com.tn", role: "vendeur", telephone: "+216 96 330 918", label: "Vendeur — comptoir 1" },
  { nom: "Faten Jlassi", email: "vendeur2@cja.com.tn", role: "vendeur", telephone: "+216 96 330 919", label: "Vendeuse — comptoir 2" },
  { nom: "Nadia Bouzid", email: "caisse@cja.com.tn", role: "caissier", telephone: "+216 95 440 552", label: "Caissière — caisse principale" },
  { nom: "Hatem Ayari", email: "caisse2@cja.com.tn", role: "caissier", telephone: "+216 95 440 553", label: "Caissier — atelier" },
  { nom: "Lotfi Gargouri", email: "comptable@cja.com.tn", role: "comptable", telephone: "+216 94 550 730", label: "Comptable" },
  { nom: "Amel Baccouche", email: "comptable2@cja.com.tn", role: "comptable", telephone: "+216 94 550 731", label: "Comptable — TVA & journaux" },
  { nom: "Mounir Ferchichi", email: "achats@cja.com.tn", role: "responsable_achats", telephone: "+216 93 660 128", label: "Responsable des achats" },
  { nom: "Karim Louati", email: "achats2@cja.com.tn", role: "responsable_achats", telephone: "+216 93 660 129", label: "Achats — fournisseurs" },
];

/** Un compte de référence par rôle (affiché sur l'écran de connexion). */
export const PRIMARY_ACCOUNTS = [
  "admin@cja.com.tn",
  "commercial@cja.com.tn",
  "magasinier@cja.com.tn",
  "vendeur@cja.com.tn",
  "caisse@cja.com.tn",
  "comptable@cja.com.tn",
  "achats@cja.com.tn",
];

let schemaReady: Promise<void> | null = null;

async function createSchema() {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS users (
      id serial PRIMARY KEY,
      nom text NOT NULL,
      email text NOT NULL,
      password_hash text NOT NULL,
      role text NOT NULL DEFAULT 'vendeur',
      telephone text,
      initials text,
      actif boolean NOT NULL DEFAULT true,
      dernier_acces timestamp with time zone,
      created_at timestamp with time zone NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS users_email_uidx ON users (lower(email))`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS revoked_sessions (signature text PRIMARY KEY, revoked_at timestamp with time zone NOT NULL DEFAULT now())`);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS cash_sessions (
      id serial PRIMARY KEY,
      date date NOT NULL,
      user_id integer,
      fond_caisse numeric(14,3) NOT NULL DEFAULT 0,
      total_entrees numeric(14,3) NOT NULL DEFAULT 0,
      total_sorties numeric(14,3) NOT NULL DEFAULT 0,
      solde_compte numeric(14,3) NOT NULL DEFAULT 0,
      statut text NOT NULL DEFAULT 'ouverte',
      notes text,
      closed_at timestamp with time zone,
      created_at timestamp with time zone NOT NULL DEFAULT now()
    )
  `);
}

export type AuthSchemaReport = { created: boolean; seeded: number; users: number };

/** Crée le schéma d'authentification au besoin et amorce les comptes. */
export async function ensureAuthSchema(): Promise<AuthSchemaReport> {
  const before = await db.execute<{ n: string }>(sql`select count(*)::text as n from information_schema.tables where table_name = 'users'`);
  const tableExisted = Number(before.rows?.[0]?.n ?? 0) > 0;

  await createSchema();

  const seeded = await ensureRoleAccounts();
  const count = await db.execute<{ n: string }>(sql`select count(*)::text as n from users`);
  const after = await db.execute<{ n: string }>(sql`select count(*)::text as n from users`);
  return { created: !tableExisted, seeded, users: Number(after.rows?.[0]?.n ?? 0) };
}

/** Version mémorisée (une seule vérification par processus, réessai si échec). */
export function ensureAuthSchemaOnce(): Promise<AuthSchemaReport> {
  if (!schemaReady) {
    schemaReady = ensureAuthSchema()
      .then(() => undefined)
      .catch((error) => {
        schemaReady = null;
        throw error;
      });
  }
  return schemaReady.then(() => ensureAuthSchemaReport());
}

let lastReport: AuthSchemaReport = { created: false, seeded: 0, users: 0 };
async function ensureAuthSchemaReport(): Promise<AuthSchemaReport> {
  if (lastReport.users === 0) lastReport = await ensureAuthSchema();
  return lastReport;
}

/** Diagnostic affiché sur /login en cas de problème de base. */
export async function authDatabaseDiagnostic(): Promise<{
  ok: boolean;
  usersTable: boolean;
  users: number;
  message?: string;
}> {
  try {
    const table = await db.execute<{ n: string }>(sql`select count(*)::text as n from information_schema.tables where table_name = 'users'`);
    const exists = Number(table.rows?.[0]?.n ?? 0) > 0;
    if (!exists) return { ok: false, usersTable: false, users: 0, message: "Table « users » absente." };
    const count = await db.execute<{ n: string }>(sql`select count(*)::text as n from users`);
    return { ok: true, usersTable: true, users: Number(count.rows?.[0]?.n ?? 0) };
  } catch (error) {
    return { ok: false, usersTable: false, users: 0, message: error instanceof Error ? error.message : "Base de données injoignable." };
  }
}


/**
 * Garantit un compte actif pour CHACUN des 7 rôles, et complète les comptes de
 * démonstration manquants. Idempotent : ne touche jamais aux comptes existants
 * (mots de passe préservés).
 */
export async function ensureRoleAccounts(): Promise<number> {
  const { ROLES } = await import("./rbac");
  const existing = await db.select({ email: users.email, role: users.role, actif: users.actif }).from(users);
  const byEmail = new Map(existing.map((u) => [u.email.toLowerCase(), u]));
  const rolesWithActive = new Set(existing.filter((u) => u.actif).map((u) => u.role));
  const passwordHash = hashPassword(DEMO_PASSWORD);
  const missing: (typeof users.$inferInsert)[] = [];
  let fallback = 0;

  for (const role of ROLES) {
    const candidates = DEMO_USERS.filter((u) => u.role === role);
    const present = candidates.filter((u) => byEmail.has(u.email.toLowerCase()));
    for (const account of candidates) {
      if (byEmail.has(account.email.toLowerCase())) continue;
      missing.push({
        nom: account.nom,
        email: account.email,
        role: account.role,
        telephone: account.telephone,
        initials: account.nom.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase(),
        passwordHash,
        actif: true,
      });
      rolesWithActive.add(role);
    }
    // Aucun compte du tout pour ce rôle → création d'un compte de secours.
    if (!rolesWithActive.has(role)) {
      fallback += 1;
      missing.push({
        nom: `Compte ${role}`,
        email: `${role}.${fallback}@cja.com.tn`,
        role,
        telephone: null,
        initials: role.slice(0, 2).toUpperCase(),
        passwordHash,
        actif: true,
      });
    }
    void present;
  }

  if (!missing.length) return 0;
  await db.insert(users).values(missing).onConflictDoNothing();
  return missing.length;
}


/** Comptes de démonstration groupés par rôle, pour l'écran de connexion. */
export function demoAccountsByRole() {
  const labels: Record<string, string> = {
    admin: "Administrateur",
    responsable_commercial: "Responsable commercial",
    magasinier: "Magasinier",
    vendeur: "Vendeur",
    caissier: "Caissier",
    comptable: "Comptable",
    responsable_achats: "Responsable des achats",
  };
  const order = ["admin", "responsable_commercial", "magasinier", "vendeur", "caissier", "comptable", "responsable_achats"];
  return order.map((role) => ({
    role,
    label: labels[role] ?? role,
    accounts: DEMO_USERS.filter((u) => u.role === role).map((u) => ({ email: u.email, label: u.label })),
  }));
}
