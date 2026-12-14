import { convertDocumentById } from "@/lib/documents";
import { handle, jsonOk, readJson, routeId } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { DOCUMENT_TYPES } from "@/lib/api/validation";
import { z } from "zod";

export const dynamic = "force-dynamic";

const convertSchema = z.object({ target: z.enum(DOCUMENT_TYPES) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params;
    const { target } = convertSchema.parse(await readJson(request));
    const { doc, source } = await convertDocumentById(routeId(id), target);
    return jsonOk(serialize(doc), { created: true, convertedFrom: { id: source.id, numero: source.numero, type: source.type } }, 201);
  });
}
