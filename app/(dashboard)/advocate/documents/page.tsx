import { prisma } from "@/lib/db/prisma";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { isSupabaseConfigured } from "@/lib/utils/env";
import { PageHeader } from "@/components/shared/page-header";
import { DocumentsManager } from "@/components/documents/documents-manager";

export const dynamic = "force-dynamic";

export default async function AdvocateDocumentsPage() {
  const user = await requirePortalPageUser("ADVOCATE");

  const [documents, cases] = await Promise.all([
    prisma.document.findMany({
      where: {
        deletedAt: null,
        case: { advocateId: user.id },
      },
      include: {
        case: { select: { id: true, caseCode: true, title: true } },
        analysis: { select: { verificationStatus: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.case.findMany({
      where: { advocateId: user.id },
      select: { id: true, caseCode: true, title: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Document Vault"
        title="Legal Documents"
        description="Upload PDF, PNG, and JPEG filings to private storage, inspect metadata, and launch AI analysis."
      />
      <DocumentsManager
        documents={documents}
        cases={cases}
        storageConfigured={isSupabaseConfigured()}
      />
    </div>
  );
}
