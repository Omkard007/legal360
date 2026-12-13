import { prisma } from "@/lib/db/prisma";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { PageHeader } from "@/components/shared/page-header";
import { ClientDocumentsList } from "@/components/clients/client-documents-list";

export const dynamic = "force-dynamic";

export default async function ClientDocumentsPage() {
  const user = await requirePortalPageUser("CLIENT");

  const shares = await prisma.documentShare.findMany({
    where: {
      clientUserId: user.id,
      revokedAt: null,
      document: { deletedAt: null },
    },
    include: {
      document: {
        select: {
          id: true,
          documentCode: true,
          originalFileName: true,
          mimeType: true,
          fileSize: true,
          category: true,
          createdAt: true,
          case: { select: { id: true, caseCode: true, title: true } },
          analysis: {
            select: {
              summary: true,
              verificationStatus: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const docs = shares.map((s) => ({
    id: s.document.id,
    documentCode: s.document.documentCode,
    originalFileName: s.document.originalFileName,
    mimeType: s.document.mimeType,
    fileSize: s.document.fileSize,
    category: s.document.category,
    createdAt: s.document.createdAt,
    canDownload: s.canDownload,
    approvedSummary:
      s.shareSummary && s.document.analysis?.verificationStatus === "APPROVED"
        ? s.document.analysis.summary
        : null,
    case: s.document.case,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Authorized Files"
        title="Shared Documents"
        description="View and download legal documents and advocate-approved summaries shared with your account."
      />
      <ClientDocumentsList documents={docs} />
    </div>
  );
}
