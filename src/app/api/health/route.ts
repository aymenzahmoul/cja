import { db } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

/**
 * Healthcheck applicatif.
 * `{ ok: true }` est conservé pour la supervision ; les détails sont additifs.
 */
export async function GET() {
  const startedAt = Date.now();
  try {
    const result = await db.execute<{ now: string; db: string }>(sql`select now()::text as now, current_database() as db`);
    const row = result.rows?.[0];
    return Response.json({
      ok: true,
      service: "cja-erp",
      database: { connected: true, name: row?.db ?? "", serverTime: row?.now ?? null },
      latencyMs: Date.now() - startedAt,
    });
  } catch {
    return Response.json({ ok: false, database: { connected: false }, latencyMs: Date.now() - startedAt }, { status: 500 });
  }
}
