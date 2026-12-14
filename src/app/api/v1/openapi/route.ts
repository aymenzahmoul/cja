import { handle, jsonOk } from "@/lib/api/http";
import { openApiDocument } from "@/lib/api/catalog";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const url = new URL(request.url);
    return jsonOk(openApiDocument(`${url.protocol}//${url.host}`));
  });
}
