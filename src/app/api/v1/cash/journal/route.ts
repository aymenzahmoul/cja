import { db } from "@/db";
import { cashSessions } from "@/db/schema";
import { getPayments } from "@/lib/data";
import { getSessionUser } from "@/lib/auth";
import { handle, jsonOk } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { csvResponse } from "@/lib/api/csv";
import { num, r3, todayISO } from "@/lib/format";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const url = new URL(request.url);
    const date = url.searchParams.get("date") ?? todayISO();
    const format = url.searchParams.get("format");
    const [payments, sessions] = await Promise.all([
      getPayments(),
      db.select().from(cashSessions).orderBy(desc(cashSessions.date)).limit(30),
    ]);
    const dayRows = payments.filter((p) => p.payment.date === date);
    const rows = dayRows.map((p) => ({
      date: p.payment.date,
      sens: p.payment.sens,
      mode: p.payment.mode,
      tiers: p.clientName ?? p.supplierName ?? "",
      document: p.docNumero ?? "",
      reference: p.payment.reference ?? "",
      montant: num(p.payment.montant),
      statut: p.payment.statut,
    }));
    const entrees = r3(rows.filter((r) => r.sens === "encaissement").reduce((s, r) => s + r.montant, 0));
    const sorties = r3(rows.filter((r) => r.sens === "decaissement").reduce((s, r) => s + r.montant, 0));
    const session = sessions.find((s) => s.date === date) ?? null;

    if (format === "csv") {
      return csvResponse(`caisse-${date}.csv`, rows, [
        { key: "date", label: "Date", value: (r) => r.date },
        { key: "sens", label: "Sens", value: (r) => r.sens },
        { key: "mode", label: "Mode", value: (r) => r.mode },
        { key: "tiers", label: "Tiers", value: (r) => r.tiers },
        { key: "document", label: "Document", value: (r) => r.document },
        { key: "reference", label: "Reference", value: (r) => r.reference },
        { key: "montant", label: "Montant TND", value: (r) => r.montant.toFixed(3) },
        { key: "statut", label: "Statut", value: (r) => r.statut },
      ]);
    }

    return jsonOk(serialize({ date, session, journal: rows }), {
      totals: { entrees, sorties, solde: r3(entrees - sorties), operations: rows.length },
      sessions: serialize(sessions),
    });
  });
}

export async function POST(request: Request) {
  return handle(request, async () => {
    const body = (await readJsonSafe(request)) as { date?: string; fondCaisse?: number; notes?: string; statut?: string; id?: number } | null;
    if (!body) return jsonOk(null, { message: "Corps JSON requis." }, 400);
    if (body.statut === "cloturee" && body.id) {
      const session = (await db.select().from(cashSessions).where(eq(cashSessions.id, body.id)).limit(1))[0];
      if (!session) return jsonOk(null, { message: "Session introuvable." }, 404);
      const payments = await getPayments();
      const dayRows = payments.filter((p) => p.payment.date === session.date);
      const entrees = r3(dayRows.filter((p) => p.payment.sens === "encaissement").reduce((s, p) => s + num(p.payment.montant), 0));
      const sorties = r3(dayRows.filter((p) => p.payment.sens === "decaissement").reduce((s, p) => s + num(p.payment.montant), 0));
      const rows = await db
        .update(cashSessions)
        .set({ statut: "cloturee", totalEntrees: entrees.toFixed(3), totalSorties: sorties.toFixed(3), soldeCompte: (num(session.fondCaisse) + entrees - sorties).toFixed(3), closedAt: new Date() })
        .where(eq(cashSessions.id, body.id))
        .returning();
      return jsonOk(serialize(rows[0]), { closed: true, entrees, sorties });
    }
    const sessionUser = await getSessionUser().catch(() => null);
    const rows = await db
      .insert(cashSessions)
      .values({
        date: body.date ?? todayISO(),
        userId: sessionUser?.id ?? null,
        fondCaisse: Number(body.fondCaisse ?? 0).toFixed(3),
        statut: "ouverte",
        notes: body.notes ?? null,
      })
      .returning();
    return jsonOk(serialize(rows[0]), { created: true }, 201);
  });
}

async function readJsonSafe(request: Request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
