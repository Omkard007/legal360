import Link from "next/link";
import { Sparkles } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import {
  ProcessingStatusBadge,
  VerificationStatusBadge,
} from "@/components/shared/status-badge";
import { AiDisclaimerBanner } from "@/components/shared/ai-disclaimer-banner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdvocateAnalysisIndexPage() {
  const user = await requirePortalPageUser("ADVOCATE");

  const docs = await prisma.document.findMany({
    where: {
      deletedAt: null,
      case: { advocateId: user.id },
    },
    include: {
      case: { select: { id: true, caseCode: true, title: true } },
      analysis: {
        select: {
          processingStatus: true,
          verificationStatus: true,
          summary: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Document Intelligence"
        title="AI Analysis & Verification Queue"
        description="Extract text, run Gemini legal analysis, and verify extracted findings before publishing."
      />

      <AiDisclaimerBanner compact />

      {docs.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No documents available for analysis"
          description="Upload a PDF, PNG, or JPEG document to run text extraction, OCR, and structured AI analysis."
          action={
            <Button asChild variant="primary">
              <Link href="/advocate/documents">Go to Documents</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {docs.map((doc) => (
            <Card key={doc.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-ink truncate">
                      {doc.originalFileName}
                    </p>
                    <p className="text-xs font-mono text-ink-muted">
                      {doc.documentCode} · {doc.case.caseCode}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 shrink-0">
                    <ProcessingStatusBadge status={doc.processingStatus} />
                    {doc.analysis && (
                      <VerificationStatusBadge
                        status={doc.analysis.verificationStatus}
                      />
                    )}
                  </div>
                </div>
                <p className="text-xs text-ink-soft line-clamp-2">
                  {doc.analysis?.summary ||
                    "Awaiting text extraction and Gemini analysis."}
                </p>
                <div className="pt-1">
                  <Button asChild variant="ink" size="sm">
                    <Link href={`/advocate/analysis/${doc.id}`}>
                      <Sparkles className="w-3.5 h-3.5 text-coral" />
                      <span>Open Workspace</span>
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
