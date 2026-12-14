import { requirePermission } from "@/lib/auth";
import { notFound } from "next/navigation";
import { DocumentDetail } from "@/components/document-detail";
import { getDocumentDetail } from "@/lib/data";
import { VENTE_TYPES } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function SaleDetailPage({ params }: { params: Promise<{ id: string }> }) {  await requirePermission("ventes");

  const { id } = await params;
  const detail = await getDocumentDetail(Number(id));
  if (!detail || !VENTE_TYPES.includes(detail.doc.type)) notFound();
  return <DocumentDetail detail={detail} mode="vente" />;
}
