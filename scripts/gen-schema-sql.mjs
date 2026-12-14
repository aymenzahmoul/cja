#!/usr/bin/env node
/**
 * Génère `src/lib/schema-sql.ts` à partir du schéma Drizzle (`src/db/schema.ts`).
 *
 *   node scripts/gen-schema-sql.mjs
 *
 * Le fichier produit contient la structure complète de la base sous forme
 * d'instructions IDEMPOTENTES (`CREATE TABLE IF NOT EXISTS`…). L'application
 * les exécute au démarrage : sur une base vierge elle crée tout, sur une base
 * existante elle ne modifie rien. À relancer après toute modification du schéma.
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const raw = execFileSync("npx", ["drizzle-kit", "export", "--config", "drizzle.config.json"], {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "ignore"],
});

const statements = raw
  .split(/;\s*\n/)
  .map((statement) => statement.trim())
  .filter((statement) => /^(CREATE|ALTER)\s/i.test(statement))
  .map((statement) =>
    statement
      .replace(/^CREATE TABLE "/i, 'CREATE TABLE IF NOT EXISTS "')
      .replace(/^CREATE UNIQUE INDEX "/i, 'CREATE UNIQUE INDEX IF NOT EXISTS "')
      .replace(/^CREATE INDEX "/i, 'CREATE INDEX IF NOT EXISTS "')
      .replace(/;$/, ""),
  );

// Index complémentaires (unicité des références, performances des listes).
const extra = [
  'CREATE UNIQUE INDEX IF NOT EXISTS "articles_reference_uidx" ON "articles" ("reference")',
  'CREATE UNIQUE INDEX IF NOT EXISTS "users_email_uidx" ON "users" (lower("email"))',
  'CREATE INDEX IF NOT EXISTS "documents_type_date_idx" ON "documents" ("type", "date" DESC)',
  'CREATE INDEX IF NOT EXISTS "documents_client_idx" ON "documents" ("client_id")',
  'CREATE INDEX IF NOT EXISTS "document_lines_document_idx" ON "document_lines" ("document_id")',
  'CREATE INDEX IF NOT EXISTS "stock_movements_date_idx" ON "stock_movements" ("date" DESC)',
  'CREATE INDEX IF NOT EXISTS "payments_date_idx" ON "payments" ("date" DESC)',
];

const tables = statements.filter((s) => s.startsWith("CREATE TABLE")).length;
const body = [...statements, ...extra].map((statement) => `  ${JSON.stringify(statement)},`).join("\n");

writeFileSync(
  new URL("../src/lib/schema-sql.ts", import.meta.url),
  `/* FICHIER GÉNÉRÉ — ne pas modifier à la main.
   Source : src/db/schema.ts · commande : node scripts/gen-schema-sql.mjs
   Structure complète de la base, en instructions idempotentes. */

export const SCHEMA_TABLE_COUNT = ${tables};

export const SCHEMA_STATEMENTS: string[] = [
${body}
];
`,
);

console.log(`src/lib/schema-sql.ts généré : ${tables} tables, ${statements.length - tables + extra.length} index.`);
