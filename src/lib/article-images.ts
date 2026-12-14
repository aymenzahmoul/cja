import "server-only";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

const MAX_BYTES = 900_000;

/**
 * Photos produit : enregistrées dans une table dédiée (et non dans la fiche
 * article) pour que les listes restent légères. La fiche ne garde que l'adresse
 * `/api/articles/{id}/image`.
 */
export async function storeArticleImage(articleId: number, dataUrl: string): Promise<boolean> {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) return false;
  const [, mime, data] = match;
  if (data.length * 0.75 > MAX_BYTES) return false;
  await db.execute(
    sql`insert into article_images (article_id, mime, data) values (${articleId}, ${mime}, ${data})
        on conflict (article_id) do update set mime = excluded.mime, data = excluded.data, updated_at = now()`,
  );
  await db
    .update(articles)
    .set({ imageUrl: `/api/articles/${articleId}/image?v=${Date.now()}` })
    .where(eq(articles.id, articleId));
  return true;
}

export async function removeArticleImage(articleId: number): Promise<void> {
  await db.execute(sql`delete from article_images where article_id = ${articleId}`);
  await db.update(articles).set({ imageUrl: null }).where(eq(articles.id, articleId));
}

export async function getArticleImage(articleId: number): Promise<{ mime: string; bytes: Buffer } | null> {
  const result = await db.execute<{ mime: string; data: string }>(
    sql`select mime, data from article_images where article_id = ${articleId}`,
  );
  const row = result.rows?.[0];
  if (!row) return null;
  return { mime: row.mime, bytes: Buffer.from(row.data, "base64") };
}
