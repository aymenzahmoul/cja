import { db } from "@/db";
import { handle, jsonOk } from "@/lib/api/http";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

const TABLES = [
  "settings", "clients", "suppliers", "articles", "price_history", "warehouses", "stock",
  "stock_movements", "offcuts", "inventory_sessions", "inventory_lines", "documents",
  "document_lines", "payments", "cut_orders", "cut_pieces", "document_sequences",
];

export async function GET(request: Request) {
  return handle(request, async () => {
    const version = await db.execute<{ version: string; db: string; schema: string }>(sql`
      select version() as version, current_database() as db, current_schema() as schema
    `);
    const tables: { name: string; rows: number }[] = [];
    for (const table of TABLES) {
      const res = await db.execute<{ n: string }>(sql`select count(*)::text as n from ${sql.identifier(table)}`);
      tables.push({ name: table, rows: Number(res.rows?.[0]?.n ?? 0) });
    }
    const migrations = await db.execute<{ count: string }>(sql`
      select count(*)::text as count from information_schema.tables where table_name = '__drizzle_migrations'
    `);
    const hasMigrationsTable = Number(migrations.rows?.[0]?.count ?? 0) > 0;
    let applied: { hash: string; created_at: string }[] = [];
    if (hasMigrationsTable) {
      const rows = await db.execute<{ hash: string; created_at: string }>(
        sql`select hash, created_at::text as created_at from drizzle.__drizzle_migrations order by created_at`,
      );
      applied = rows.rows ?? [];
    }
    const info = version.rows?.[0];
    return jsonOk({
      database: {
        engine: "PostgreSQL",
        version: (info?.version ?? "").split(" ").slice(0, 2).join(" "),
        name: info?.db ?? "",
        schema: info?.schema ?? "public",
        orm: "Drizzle ORM (node-postgres)",
        tables,
        totalRows: tables.reduce((s, t) => s + t.rows, 0),
      },
      migrations: {
        folder: "./drizzle",
        trackingTable: hasMigrationsTable ? "drizzle.__drizzle_migrations" : null,
        appliedCount: applied.length,
        applied,
      },
      seeds: {
        scripts: ["src/lib/seed.ts (chargement automatique au démarrage)"],
        description: "Catalogue par séries (67, 40, 45…), stock et activité d'exemple.",
      },
      runtime: {
        node: process.version,
        environment: process.env.NODE_ENV ?? "development",
        currency: "TND",
      },
    });
  });
}
