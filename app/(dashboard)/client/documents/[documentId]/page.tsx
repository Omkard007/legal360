import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { requireDocumentAccess } from "@/lib/auth/guards";
import { createSignedDocumentUrl } from "@/lib/storage/supabase";
import { isSupabaseConfigured } from "@/lib/utils/env";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DOCUMENT_CATEGORY_LABELS } from "@/types";
import { formatDateTimeIST } from "@/lib/utils/date";

export const dynamic = "force-dynamic";

export default async function ClientDocumentDetailPage({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  await requirePortalPageUser("CLIENT");
  const { documentId } = await params;

  let access;
  try {
    access = await requireDocumentAccess(documentId);
  } catch {
    notFound();
  }

  if (access.accessMode !== "CLIENT") {
    notFound();
  }

  const doc = access.document;
  const share = access.share;

  const analysis = await prisma.documentAnalysis.findUnique({
    where: { documentId: doc.id },
    select: {
      summary: true,
      verificationStatus: true,
    },
  });

  const approvedSummary =
    share?.shareSummary && analysis?.verificationStatus === "APPROVED"
      ? analysis.summary
      : null;

  let signedPreviewUrl: string | null = null;
  let signedDownloadUrl: string | null = null;
  if (isSupabaseConfigured()) {
    signedPreviewUrl = await createSignedDocumentUrl(doc.storagePath, 180).catch(
      () => null
    );
    if (share?.canDownload) {
      signedDownloadUrl = await createSignedDocumentUrl(
        doc.storagePath,
        120,
        doc.originalFileName
      ).catch(() => null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Shared Document · ${doc.documentCode}`}
        title={doc.originalFileName}
        description={`Case ${doc.case.caseCode} — ${doc.case.title}`}
        actions={
          <div className="flex items-center gap-2">
            <Button asChild variant="secondary" size="sm">
              <Link href="/client/documents">
                <ArrowLeft className="w-4 h-4" />
                <span>All Documents</span>
              </Link>
            </Button>
            {share?.canDownload && signedDownloadUrl && (
              <Button asChild variant="primary" size="sm">
                <a
                  href={signedDownloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download</span>
                </a>
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle className="text-base">Document Preview</CardTitle>
          </CardHeader>
          <CardContent>
            {!signedPreviewUrl ? (
              <div className="rounded-[12px] border border-dashed border-line bg-paper p-8 text-center text-sm text-ink-soft">
                Document preview unavailable. Private storage may not be
                configured in this environment.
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
            <CardTitle className="text-base">Document Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <Badge variant="default">
                {DOCUMENT_CATEGORY_LABELS[doc.category]}
              </Badge>
            </div>
            <div>
              <p className="text-xs font-mono text-ink-muted">FILE SIZE</p>
              <p className="font-mono text-ink">
                {Math.round(doc.fileSize / 1024)} KB
              </p>
            </div>
            <div>
              <p className="text-xs font-mono text-ink-muted">SHARED ON</p>
              <p className="text-ink">{formatDateTimeIST(doc.createdAt)}</p>
            </div>
            {approvedSummary && (
              <div className="rounded-[10px] border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-ink space-y-1.5">
                <p className="font-mono font-bold uppercase text-[10px] text-emerald-800">
                  AI-Assisted · Advocate-Verified Summary
                </p>
                <p className="leading-relaxed">{approvedSummary}</p>
                <p className="text-[11px] text-ink-muted">
                  AI-generated information may contain errors and is not a
                  substitute for professional legal advice.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
