import Link from "next/link";
import { notFound } from "next/navigation";
import { Sparkles } from "lucide-react";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { getAdvocateDocumentAnalysisDetail } from "@/services/analysis/analysis.service";
import { createSignedDocumentUrl } from "@/lib/storage/supabase";
import { isSupabaseConfigured } from "@/lib/utils/env";
import { PageHeader } from "@/components/shared/page-header";
import {
  ProcessingStatusBadge,
  VerificationStatusBadge,
} from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DOCUMENT_CATEGORY_LABELS } from "@/types";
import { formatDateTimeIST } from "@/lib/utils/date";
import { DocumentRenameCard } from "@/components/documents/document-rename-card";

export const dynamic = "force-dynamic";

export default async function AdvocateDocumentDetailPage({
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
        eyebrow={`Document · ${doc.documentCode}`}
        title={doc.originalFileName}
        description={`Case ${doc.case.caseCode} — ${doc.case.title}`}
        actions={
          <Button asChild variant="primary">
            <Link href={`/advocate/analysis/${doc.id}`}>
              <Sparkles className="w-4 h-4" />
              <span>Open AI Analysis Workspace</span>
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle className="text-base">Private Document Preview</CardTitle>
          </CardHeader>
          <CardContent>
            {!signedPreviewUrl ? (
              <div className="rounded-[12px] border border-dashed border-line bg-paper p-8 text-center text-sm text-ink-soft">
                Preview unavailable. Ensure Supabase private storage credentials
                are configured.
              </div>
            ) : doc.mimeType === "application/pdf" ? (
              <iframe
                src={signedPreviewUrl}
                title={doc.originalFileName}
                className="w-full h-[640px] rounded-[12px] border border-line bg-white"
              />
            ) : (
              <div className="rounded-[12px] border border-line bg-paper p-4 flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={signedPreviewUrl}
                  alt={doc.originalFileName}
                  className="max-h-[640px] object-contain rounded-lg"
                />
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4 h-fit">
          <CardHeader>
            <CardTitle className="text-base">Document Metadata</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <ProcessingStatusBadge status={doc.processingStatus} />
              {doc.analysis && (
                <VerificationStatusBadge
                  status={doc.analysis.verificationStatus}
                />
              )}
            </div>
            <div>
              <p className="text-xs font-mono text-ink-muted">CATEGORY</p>
              <p className="font-semibold text-ink">
                {DOCUMENT_CATEGORY_LABELS[doc.category]}
              </p>
            </div>
            <div>
              <p className="text-xs font-mono text-ink-muted">MIME TYPE &amp; SIZE</p>
              <p className="font-mono text-xs text-ink">
                {doc.mimeType} · {Math.round(doc.fileSize / 1024)} KB
              </p>
            </div>
            <div>
              <p className="text-xs font-mono text-ink-muted">UPLOADED</p>
              <p className="text-ink">{formatDateTimeIST(doc.createdAt)}</p>
            </div>
            <div>
              <p className="text-xs font-mono text-ink-muted">ACTIVE CLIENT SHARES</p>
              <p className="text-ink">{doc.shares.length}</p>
            </div>
            <DocumentRenameCard
              documentId={doc.id}
              initialFileName={doc.originalFileName}
              initialCategory={doc.category}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
