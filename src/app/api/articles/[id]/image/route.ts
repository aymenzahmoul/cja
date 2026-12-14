import { getArticleImage } from "@/lib/article-images";

export const dynamic = "force-dynamic";

/** Photo d'un article (adresse versionnée → mise en cache longue). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const articleId = Number(id);
  if (!Number.isInteger(articleId) || articleId <= 0) return new Response("Identifiant invalide", { status: 400 });
  const image = await getArticleImage(articleId).catch(() => null);
  if (!image) return new Response("Image introuvable", { status: 404 });
  return new Response(new Uint8Array(image.bytes), {
    headers: {
      "Content-Type": image.mime,
      "Cache-Control": "public, max-age=604800, immutable",
    },
  });
}
