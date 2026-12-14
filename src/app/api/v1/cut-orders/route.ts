import { db } from "@/db";
import { articles, cutOrders, cutPieces } from "@/db/schema";
import { getCutOrders } from "@/lib/data";
import { nextNumero } from "@/lib/documents";
import { handle, jsonOk, paginate, pagination, readJson } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { cutOrderSchema } from "@/lib/api/validation";
import { num, optimizeBars, r3, todayISO } from "@/lib/format";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const url = new URL(request.url);
    const p = pagination(url, 50);
    const statut = url.searchParams.get("statut");
    const clientId = Number(url.searchParams.get("clientId") ?? 0);
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const rows = await getCutOrders();
    const filtered = rows
      .filter(
        (o) =>
          (!statut || o.statut === statut) &&
          (!clientId || o.clientId === clientId) &&
          (!from || o.date >= from) &&
          (!to || o.date <= to),
      )
      .map((o) => {
        const plan = optimizeBars(
          o.pieces.map((x) => ({ designation: x.designation, longueur: num(x.longueur), quantite: x.quantite })),
          num(o.longueurBarre) || 6000,
        );
        return { ...o, rendement: plan.yieldPct, piècesTotal: o.pieces.reduce((s, x) => s + x.quantite, 0) };
      });
    const result = paginate(filtered, p);
    return jsonOk(serialize(result.data), result.meta);
  });
}

export async function POST(request: Request) {
  return handle(request, async () => {
    const payload = cutOrderSchema.parse(await readJson(request));
    const article = (await db.select().from(articles).where(eq(articles.id, payload.articleId)).limit(1))[0];
    if (!article) throw new Error("Article introuvable.");
    const date = payload.date ?? todayISO();
    const plan = optimizeBars(payload.pieces, payload.longueurBarre);
    const barres = payload.nombreBarres ?? Math.max(1, plan.barCount);
    const numero = await nextNumero("ordre_decoupe", date);
    const rows = await db
      .insert(cutOrders)
      .values({
        numero,
        date,
        statut: "a_faire",
        articleId: payload.articleId,
        warehouseId: payload.warehouseId,
        clientId: payload.clientId ?? null,
        documentId: payload.documentId ?? null,
        longueurBarre: payload.longueurBarre.toFixed(1),
        margeChute: payload.margeChute.toFixed(2),
        nombreBarres: barres,
        operateur: payload.operateur,
        notes: payload.notes,
      })
      .returning();
    await db.insert(cutPieces).values(
      payload.pieces.map((piece, idx) => ({
        cutOrderId: rows[0].id,
        designation: piece.designation,
        longueur: piece.longueur.toFixed(1),
        largeur: piece.largeur ? piece.largeur.toFixed(1) : null,
        quantite: piece.quantite,
        poids: r3((piece.longueur / 1000) * piece.quantite * num(article.poidsParMetre)).toFixed(3),
        ordre: idx + 1,
      })),
    );
    return jsonOk(serialize(rows[0]), { created: true, plan: { barres, rendement: plan.yieldPct, chute: plan.totalWaste } }, 201);
  });
}
