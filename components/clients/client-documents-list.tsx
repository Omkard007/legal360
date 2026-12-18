"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Download, Eye, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/page-header";
import { formatDateIST } from "@/lib/utils/date";
import { DOCUMENT_CATEGORY_LABELS, type DocumentCategory } from "@/types";

export interface ClientSharedDocItem {
  id: string;
  documentCode: string;
  originalFileName: string;
  mimeType: string;
  fileSize: number;
  category: DocumentCategory;
  createdAt: string | Date;
  canDownload: boolean;
  approvedSummary: string | null;
  case?: { id: string; caseCode: string; title: string };
}

export function ClientDocumentsList({
  documents,
}: {
  documents: ClientSharedDocItem[];
}) {
  const [loadingId, setLoadingId] = useState<string | null>(null);

  async function openDocument(id: string, mode: "preview" | "download") {
    setLoadingId(id);
    try {
      const res = await fetch(`/api/documents/${id}/download?mode=${mode}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Access denied.");
      window.open(json.data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not open file.");
    } finally {
      setLoadingId(null);
    }
  }

  if (documents.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No shared documents"
        description="Only documents explicitly shared by your advocate appear here."
      />
    );
  }

  return (
    <div className="space-y-4">
      {documents.map((doc) => (
        <Card key={doc.id}>
          <CardContent className="p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/client/documents/${doc.id}`}
                    className="font-bold text-sm text-ink hover:text-coral-ink"
                  >
                    {doc.originalFileName}
                  </Link>
                  <Badge variant="default">
                    {DOCUMENT_CATEGORY_LABELS[doc.category]}
                  </Badge>
                </div>
                <p className="text-xs font-mono text-ink-muted mt-0.5">
                  {doc.documentCode}
                  {doc.case ? ` · ${doc.case.caseCode}` : ""} ·{" "}
                  {Math.round(doc.fileSize / 1024)} KB · Shared{" "}
                  {formatDateIST(doc.createdAt)}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={loadingId === doc.id}
                  onClick={() => openDocument(doc.id, "preview")}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </Button>
                {doc.canDownload && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={loadingId === doc.id}
                    onClick={() => openDocument(doc.id, "download")}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </Button>
                )}
              </div>
            </div>

            {doc.approvedSummary && (
              <div className="rounded-[10px] border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-ink space-y-1.5">
                <p className="font-mono font-bold uppercase text-[10px] text-emerald-800">
                  AI-Assisted · Advocate-Verified Summary
                </p>
                <p className="leading-relaxed">{doc.approvedSummary}</p>
                <p className="text-[11px] text-ink-muted">
                  AI-generated information may contain errors and is not a
                  substitute for professional legal advice.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
