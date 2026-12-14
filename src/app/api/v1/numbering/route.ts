import { db } from "@/db";
import { documentSequences, settings as settingsTable } from "@/db/schema";
import { getSettings } from "@/lib/data";
import { handle, jsonOk, readJson } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { numberingSchema } from "@/lib/api/validation";
import { DEFAULT_PREFIX, type NumberingMap } from "@/lib/documents";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

const TYPES = [
  "devis", "commande_client", "bl", "facture", "avoir",
  "demande_achat", "commande_fournisseur", "reception", "facture_fournisseur", "ordre_decoupe",
];

async function numberingState() {
  const settings = await getSettings();
  const rules = (settings.numbering ?? {}) as NumberingMap;
  const year = new Date().getFullYear();
  const sequences = await db.select().from(documentSequences);
  return TYPES.map((type) => {
    const rule = rules[type] ?? { prefix: DEFAULT_PREFIX[type] ?? "DOC", padding: 4 };
    const last = sequences.find((s) => s.documentType === type && s.year === year)?.lastNumber ?? 0;
    return {
      type,
      prefix: rule.prefix,
      padding: rule.padding,
      year,
      lastNumber: last,
      nextNumber: `${rule.prefix}-${year}-${String(last + 1).padStart(rule.padding, "0")}`,
    };
  });
}

export async function GET(request: Request) {
  return handle(request, async () => {
    const state = await numberingState();
    return jsonOk(serialize(state), { year: new Date().getFullYear(), compteurs: state.length });
  });
}

export async function PATCH(request: Request) {
  return handle(request, async () => {
    const { rules } = numberingSchema.parse(await readJson(request));
    const current = await getSettings();
    const merged = { ...((current.numbering ?? {}) as NumberingMap) };
    for (const [type, rule] of Object.entries(rules)) {
      if (!TYPES.includes(type)) continue;
      merged[type] = { prefix: rule.prefix, padding: rule.padding };
    }
    await db.update(settingsTable).set({ numbering: merged, updatedAt: new Date() }).where(eq(settingsTable.id, 1));
    const state = await numberingState();
    return jsonOk(serialize(state), { updated: Object.keys(rules).length });
  });
}
