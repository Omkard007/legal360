"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { FileUp, Loader2, UploadCloud } from "lucide-react";
import { DOCUMENT_CATEGORY_LABELS, type DocumentCategory } from "@/types";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils/cn";

export function DocumentUploader({
  cases,
  defaultCaseId,
  onUploaded,
}: {
  cases: Array<{ id: string; caseCode: string; title: string }>;
  defaultCaseId?: string;
  onUploaded?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [caseId, setCaseId] = useState(defaultCaseId ?? cases[0]?.id ?? "");
  const [category, setCategory] = useState<DocumentCategory>("COURT_ORDER");
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  function handleFilePick(file: File | null) {
    if (!file) return;
    const allowed = ["application/pdf", "image/png", "image/jpeg"];
    if (!allowed.includes(file.type)) {
      toast.error("Only PDF, PNG, and JPEG files are supported.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File exceeds the default 10 MB upload size limit.");
      return;
    }
    setSelectedFile(file);
  }

  async function handleUpload() {
    if (!selectedFile || !caseId) {
      toast.error("Select a case and a valid file first.");
      return;
    }

    setUploading(true);
    setProgress(15);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("caseId", caseId);
      formData.append("category", category);

      const xhrResult = await new Promise<{ ok: boolean; message?: string }>(
        (resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("POST", "/api/documents");
          xhr.upload.onprogress = (ev) => {
            if (ev.lengthComputable) {
              const pct = Math.min(90, Math.round((ev.loaded / ev.total) * 90));
              setProgress(pct);
            }
          };
          xhr.onload = () => {
            setProgress(100);
            try {
              const json = JSON.parse(xhr.responseText);
              if (xhr.status >= 200 && xhr.status < 300) {
                resolve({ ok: true });
              } else {
                resolve({
                  ok: false,
                  message: json?.error?.message ?? "Upload failed.",
                });
              }
            } catch {
              resolve({ ok: false, message: "Invalid server response." });
            }
          };
          xhr.onerror = () => reject(new Error("Network error during upload."));
          xhr.send(formData);
        }
      );

      if (!xhrResult.ok) {
        throw new Error(xhrResult.message ?? "Upload failed.");
      }

      toast.success(`Uploaded "${selectedFile.name}" to private storage.`);
      setSelectedFile(null);
      if (inputRef.current) inputRef.current.value = "";
      onUploaded?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 600);
    }
  }

  return (
    <div className="rounded-[16px] border border-line bg-card p-5 space-y-4 shadow-card">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {!defaultCaseId && (
          <div className="space-y-1.5">
            <Label htmlFor="doc-case">Target Case</Label>
            <select
              id="doc-case"
              value={caseId}
              onChange={(e) => setCaseId(e.target.value)}
              className="h-10 w-full rounded-[10px] border border-line bg-white px-3 text-sm text-ink"
            >
              {cases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.caseCode} — {c.title}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className={cn("space-y-1.5", defaultCaseId && "sm:col-span-2")}>
          <Label htmlFor="doc-category">Document Category</Label>
          <select
            id="doc-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as DocumentCategory)}
            className="h-10 w-full rounded-[10px] border border-line bg-white px-3 text-sm text-ink"
          >
            {Object.entries(DOCUMENT_CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFilePick(e.dataTransfer.files?.[0] ?? null);
        }}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "rounded-[14px] border-2 border-dashed p-6 text-center cursor-pointer transition-colors space-y-2",
          dragging
            ? "border-coral bg-coral-tint/40"
            : "border-line bg-paper/50 hover:border-ink-muted"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
          className="hidden"
          onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
        />
        <UploadCloud className="w-8 h-8 text-coral-ink mx-auto" />
        <p className="text-sm font-semibold text-ink">
          {selectedFile
            ? selectedFile.name
            : "Drag & drop a legal document here, or click to browse"}
        </p>
        <p className="text-xs text-ink-muted">
          Supports PDF, PNG, JPEG · Max 10 MB · Stored in private encrypted
          storage
        </p>
      </div>

      {uploading && (
        <div className="space-y-1">
          <div className="h-2 w-full rounded-full bg-paper-deep overflow-hidden">
            <div
              className="h-full bg-coral transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs font-mono text-ink-muted text-right">
            {progress}%
          </p>
        </div>
      )}

      <div className="flex justify-end">
        <Button
          type="button"
          variant="primary"
          disabled={!selectedFile || !caseId || uploading}
          onClick={handleUpload}
        >
          {uploading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <FileUp className="w-4 h-4" />
          )}
          <span>{uploading ? "Uploading..." : "Upload Document"}</span>
        </Button>
      </div>
    </div>
  );
}
