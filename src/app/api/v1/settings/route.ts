import { db } from "@/db";
import { settings as settingsTable } from "@/db/schema";
import { getSettings } from "@/lib/data";
import { handle, jsonOk, readJson } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { settingsSchema } from "@/lib/api/validation";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const settings = await getSettings();
    return jsonOk(serialize(settings));
  });
}

export async function PATCH(request: Request) {
  return handle(request, async () => {
    const payload = settingsSchema.parse(await readJson(request));
    const patch: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(payload)) {
      if (value === undefined) continue;
      if (key === "tvaDefault") patch[key] = Number(value).toFixed(2);
      else if (key === "timbreFiscal") patch[key] = Number(value).toFixed(3);
      else if (key === "cutWasteMargin") patch[key] = Number(value).toFixed(2);
      else patch[key] = value;
    }
    if (!Object.keys(patch).length) return new Response(null, { status: 400 });
    patch.updatedAt = new Date();
    const rows = await db.update(settingsTable).set(patch).where(eq(settingsTable.id, 1)).returning();
    return jsonOk(serialize(rows[0]));
  });
}
