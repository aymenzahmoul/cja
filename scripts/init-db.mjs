#!/usr/bin/env node
/**
 * Initialisation de la base de données de l'ERP Contoir Djerba Aluminium.
 *
 *   node scripts/init-db.mjs          → applique le schéma (drizzle-kit push) + baseline des migrations
 *   node scripts/init-db.mjs --seed   → en plus, (re)charge les données de démonstration
 *
 * Variables : DATABASE_URL (lue depuis .env si absente de l'environnement).
 */
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import pg from "pg";

function loadEnv() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  try {
    const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
    const match = env.match(/DATABASE_URL=(.+)/);
    if (match) return match[1].trim().replace(/^"|"$/g, "");
  } catch {}
  return "postgresql://postgres:postgres@127.0.0.1:5432/app_db";
}

const databaseUrl = loadEnv();
process.env.DATABASE_URL = databaseUrl;
const seed = process.argv.includes("--seed");

console.log("→ Base cible :", databaseUrl.replace(/:\/\/.*@/, "://***@"));

console.log("→ Application du schéma (drizzle-kit push)…");
const push = spawnSync("npx", ["drizzle-kit", "push", "--config", "drizzle.config.json"], {
  stdio: "inherit",
  env: process.env,
});
if (push.status !== 0) {
  console.error("✗ Échec de l'application du schéma.");
  process.exit(push.status ?? 1);
}

const client = new pg.Client({ connectionString: databaseUrl });
await client.connect();

// --- Suivi des migrations (compatible drizzle-orm/migrator) ----------------
const journalPath = new URL("../drizzle/meta/_journal.json", import.meta.url);
let entries = [];
try {
  entries = JSON.parse(readFileSync(journalPath, "utf8")).entries ?? [];
} catch {
  console.warn("! Aucun journal de migration trouvé (dossier drizzle absent).");
}

await client.query("CREATE SCHEMA IF NOT EXISTS drizzle");
await client.query(`CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
  id serial PRIMARY KEY,
  hash text NOT NULL,
  created_at bigint
)`);

for (const entry of entries) {
  const file = readdirSync(new URL("../drizzle", import.meta.url)).find((f) => f.startsWith(entry.tag) && f.endsWith(".sql"));
  if (!file) continue;
  const sqlText = readFileSync(new URL(`../drizzle/${file}`, import.meta.url), "utf8");
  const hash = createHash("sha256").update(sqlText).digest("hex");
  const exists = await client.query("select 1 from drizzle.__drizzle_migrations where hash = $1", [hash]);
  if (exists.rowCount === 0) {
    await client.query("insert into drizzle.__drizzle_migrations (hash, created_at) values ($1, $2)", [hash, entry.when]);
    console.log(`  ✓ migration baseline : ${entry.tag}`);
  } else {
    console.log(`  • migration déjà suivie : ${entry.tag}`);
  }
}

const tables = await client.query(
  "select table_name from information_schema.tables where table_schema = 'public' order by table_name",
);
console.log(`→ ${tables.rowCount} tables disponibles :`, tables.rows.map((r) => r.table_name).join(", "));
await client.end();

// Comptes utilisateurs : toujours garantis (idempotent).
{
  console.log("→ Création / vérification des comptes utilisateurs…");
  const res = spawnSync("node", ["scripts/seed-users.mjs"], { stdio: "inherit", env: process.env });
  if (res.status !== 0) console.warn("! Comptes utilisateurs non créés (les tables users existent-elles ?).");
}

if (seed) {
  console.log("→ Le catalogue par séries est chargé automatiquement au premier démarrage de l'application,");
  console.log("  ou depuis Paramètres → Données de l'application.");
}

console.log("✅ Base de données prête.");
