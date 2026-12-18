"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, Download, Eye, FileText, Sparkles, Trash2 } from "lucide-react";
import { DocumentUploader } from "@/components/documents/document-uploader";
import {
  ProcessingStatusBadge,
  VerificationStatusBadge,
} from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/page-header";
import { ConfirmDialog } from "@/components/shared/ai-disclaimer-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateIST } from "@/lib/utils/date";
import {
  DOCUMENT_CATEGORY_LABELS,
  type DocumentCategory,
  type DocumentProcessingStatus,
  type VerificationStatus,
} from "@/types";

interface DocRow {
  id: string;
  documentCode: string;
  originalFileName: string;
  mimeType: string;
  fileSize: number;
  category: DocumentCategory;
  processingStatus: DocumentProcessingStatus;
  createdAt: string | Date;
  case: { id: string; caseCode: string; title: string };
  analysis: {
    verificationStatus: VerificationStatus;
  } | null;
}

export function DocumentsManager({
  documents,
  cases,
  storageConfigured = true,
}: {
  documents: DocRow[];
  cases: Array<{ id: string; caseCode: string; title: string }>;
  storageConfigured?: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = documents.filter((d) => {
    const matchesSearch =
      !search.trim() ||
      d.originalFileName.toLowerCase().includes(search.toLowerCase()) ||
      d.documentCode.toLowerCase().includes(search.toLowerCase()) ||
      d.case.caseCode.toLowerCase().includes(search.toLowerCase());
    const matchesCat = !categoryFilter || d.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  async function handleDownload(id: string) {
    try {
      const res = await fetch(`/api/documents/${id}/download?mode=download`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Download failed.");
      window.open(json.data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Download failed.");
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/documents/${deleteId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete document.");
      toast.success("Document removed.");
      setDeleteId(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {!storageConfigured && (
        <div
          role="alert"
          className="rounded-[12px] border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950 flex items-start gap-3"
        >
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Private Storage Configuration Required</p>
            <p className="text-amber-900">
              Configure <code className="font-mono">SUPABASE_URL</code>,{" "}
              <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code>, and{" "}
              <code className="font-mono">SUPABASE_STORAGE_BUCKET</code> to
              enable private document uploads and signed downloads.
            </p>
          </div>
        </div>
      )}

      {cases.length > 0 && storageConfigured && (
        <DocumentUploader cases={cases} onUploaded={() => router.refresh()} />
      )}

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <CardTitle className="text-base">
            Uploaded Documents ({filtered.length})
          </CardTitle>
          <div className="flex flex-wrap gap-2">
            <Input
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Filter filename or code..."
              className="w-56"
            />
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setPage(1);
                setCategoryFilter(e.target.value);
              }}
              className="h-10 rounded-[10px] border border-line bg-white px-3 text-sm"
            >
              <option value="">All Categories</option>
              {Object.entries(DOCUMENT_CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No documents found"
              description={
                cases.length === 0
                  ? "Create a case first before uploading legal documents."
                  : "Upload a PDF, PNG, or JPEG filing above."
              }
            />
          ) : (
            <div className="divide-y divide-line">
              {paginated.map((doc) => (
                <div
                  key={doc.id}
                  className="py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/advocate/documents/${doc.id}`}
                        className="font-bold text-sm text-ink hover:text-coral-ink truncate"
                      >
                        {doc.originalFileName}
                      </Link>
                      <ProcessingStatusBadge status={doc.processingStatus} />
                      {doc.analysis && (
                        <VerificationStatusBadge
                          status={doc.analysis.verificationStatus}
                        />
                      )}
                    </div>
                    <p className="text-xs font-mono text-ink-muted">
                      {doc.documentCode} ·{" "}
                      <Link
                        href={`/advocate/cases/${doc.case.id}`}
                        className="underline underline-offset-2"
                      >
                        {doc.case.caseCode}
                      </Link>{" "}
                      · {DOCUMENT_CATEGORY_LABELS[doc.category]} ·{" "}
                      {Math.round(doc.fileSize / 1024)} KB ·{" "}
                      {formatDateIST(doc.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button asChild variant="secondary" size="sm">
                      <Link href={`/advocate/documents/${doc.id}`}>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </Link>
                    </Button>
                    <Button asChild variant="ink" size="sm">
                      <Link href={`/advocate/analysis/${doc.id}`}>
                        <Sparkles className="w-3.5 h-3.5 text-coral" />
                        <span>AI Analysis</span>
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDownload(doc.id)}
                      aria-label="Download document"
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteId(doc.id)}
                      className="text-coral-ink"
                      aria-label="Delete document"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
        {filtered.length > 0 && (
          <div className="px-5 py-3 border-t border-line bg-paper/50 flex items-center justify-between text-xs text-ink-muted">
            <span>
              Page {safePage} of {totalPages} ({filtered.length} documents)
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete Legal Document"
        description="This removes the document from active case records and revokes client shares."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
