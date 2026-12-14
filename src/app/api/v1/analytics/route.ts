import { getAnalytics } from "@/lib/data";
import { handle, jsonOk } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(request, async () => {
    const analytics = await getAnalytics();
    return jsonOk(serialize(analytics), { currency: "TND", decimals: 3, generatedAt: new Date().toISOString() });
  });
}
