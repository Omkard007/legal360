"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DOCUMENT_CATEGORY_LABELS, type DocumentCategory } from "@/types";

export function DocumentRenameCard({
  documentId,
  initialFileName,
  initialCategory,
}: {
  documentId: string;
  initialFileName: string;
  initialCategory: DocumentCategory;
}) {
  const router = useRouter();
  const [fileName, setFileName] = useState(initialFileName);
  const [category, setCategory] = useState<DocumentCategory>(initialCategory);
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!fileName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/documents/${documentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalFileName: fileName.trim(),
          category,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed to update document.");
      toast.success("Document metadata updated.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-3 pt-4 border-t border-line">
      <div className="space-y-1.5">
        <Label htmlFor="doc-rename-input">Document Title / Filename</Label>
        <Input
          id="doc-rename-input"
          required
          value={fileName}
          onChange={(e) => setFileName(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="doc-recat-select">Category</Label>
        <select
          id="doc-recat-select"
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
      <Button type="submit" variant="secondary" size="sm" disabled={saving}>
        <Save className="w-3.5 h-3.5" />
        <span>{saving ? "Saving..." : "Update Metadata"}</span>
      </Button>
    </form>
  );
}
