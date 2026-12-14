import { requirePermission } from "@/lib/auth";
import { notFound } from "next/navigation";
import { DocumentDetail } from "@/components/document-detail";
import { getDocumentDetail, ACHAT_TYPES } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function PurchaseDetailPage({ params }: { params: Promise<{ id: string }> }) {  await requirePermission("achats");

  const { id } = await params;
  const detail = await getDocumentDetail(Number(id));
  if (!detail || !ACHAT_TYPES.includes(detail.doc.type)) notFound();
  return <DocumentDetail detail={detail} mode="achat" />;
}
