import { notFound } from "next/navigation";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { getAdvocateDocumentAnalysisDetail } from "@/services/analysis/analysis.service";
import { createSignedDocumentUrl } from "@/lib/storage/supabase";
import { isGeminiConfigured, isSupabaseConfigured } from "@/lib/utils/env";
import type { LegalDocumentAnalysis } from "@/lib/validation/analysis";
import { PageHeader } from "@/components/shared/page-header";
import { SplitAnalysisWorkspace } from "@/components/analysis/split-analysis-workspace";

export const dynamic = "force-dynamic";

export default async function AdvocateAnalysisDocumentPage({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  const user = await requirePortalPageUser("ADVOCATE");
  const { documentId } = await params;

  let detail;
  try {
    detail = await getAdvocateDocumentAnalysisDetail(documentId, user.id);
  } catch {
    notFound();
  }

  let signedPreviewUrl: string | null = null;
  if (isSupabaseConfigured()) {
    signedPreviewUrl = await createSignedDocumentUrl(
      detail.document.storagePath,
      180
    ).catch(() => null);
  }

  const doc = detail.document;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`AI Intelligence · ${doc.documentCode}`}
        title={doc.originalFileName}
        description={`Case ${doc.case.caseCode} — ${doc.case.title}`}
      />
      <SplitAnalysisWorkspace
        document={{
          id: doc.id,
          documentCode: doc.documentCode,
          originalFileName: doc.originalFileName,
          mimeType: doc.mimeType,
          category: doc.category,
          processingStatus: doc.processingStatus,
          pageCount: doc.pageCount,
          case: doc.case,
        }}
        signedPreviewUrl={signedPreviewUrl}
        geminiConfigured={isGeminiConfigured()}
        initialExtractedText={detail.extractedText}
        initialAnalysis={
          doc.analysis
            ? {
                summary: doc.analysis.summary,
                structuredAnalysis: doc.analysis
                  .structuredAnalysis as LegalDocumentAnalysis | null,
                advocateEditedAnalysis: doc.analysis
                  .advocateEditedAnalysis as LegalDocumentAnalysis | null,
                processingStatus: doc.analysis.processingStatus,
                verificationStatus: doc.analysis.verificationStatus,
                verificationNotes: doc.analysis.verificationNotes,
                modelIdentifier: doc.analysis.modelIdentifier,
                errorMessage: doc.analysis.errorMessage,
              }
            : null
        }
      />
    </div>
  );
}
