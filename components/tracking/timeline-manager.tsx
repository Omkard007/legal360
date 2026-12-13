"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { GitCommitHorizontal, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/shared/page-header";
import { formatDateIST } from "@/lib/utils/date";
import type { TimelineEventCategory, TimelineSourceType } from "@/types";

interface TimelineRow {
  id: string;
  caseId: string;
  title: string;
  description: string;
  eventDate: string | Date;
  category: TimelineEventCategory;
  sourceType: TimelineSourceType;
  visibleToClient: boolean;
  sourceReference: string | null;
  case: { id: string; caseCode: string; title: string };
  sourceDocument: {
    id: string;
    documentCode: string;
    originalFileName: string;
  } | null;
}

export function TimelineManager({
  events,
  cases,
}: {
  events: TimelineRow[];
  cases: Array<{ id: string; caseCode: string; title: string }>;
}) {
  const router = useRouter();
  const [caseFilter, setCaseFilter] = useState("");
  const [open, setOpen] = useState(false);
  const [caseId, setCaseId] = useState(cases[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [category, setCategory] = useState<TimelineEventCategory>("GENERAL");
  const [description, setDescription] = useState("");
  const [visibleToClient, setVisibleToClient] = useState(false);
  const [saving, setSaving] = useState(false);

  const filtered = events.filter(
    (e) => !caseFilter || e.caseId === caseFilter
  );

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/timeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId,
          title,
          description,
          eventDate,
          category,
          visibleToClient,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed to add event.");
      toast.success("Timeline event created.");
      setOpen(false);
      setTitle("");
      setDescription("");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error adding event.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch("/api/timeline", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error("Failed to delete event.");
      toast.success("Timeline event removed.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <select
          aria-label="Filter by case"
          value={caseFilter}
          onChange={(e) => setCaseFilter(e.target.value)}
          className="h-10 rounded-[10px] border border-line bg-white px-3 text-sm sm:w-72"
        >
          <option value="">All Cases</option>
          {cases.map((c) => (
            <option key={c.id} value={c.id}>
              {c.caseCode} — {c.title}
            </option>
          ))}
        </select>

        {cases.length > 0 && (
          <Button type="button" variant="primary" onClick={() => setOpen(true)}>
            <Plus className="w-4 h-4" />
            <span>Add Timeline Event</span>
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={GitCommitHorizontal}
          title="No timeline events recorded"
          description="Add manual milestones or approve suggested events from AI document analysis."
        />
      ) : (
        <Card>
          <CardContent className="p-6">
            <div className="relative pl-6 border-l-2 border-line space-y-6">
              {filtered.map((ev) => (
                <div key={ev.id} className="relative flex justify-between gap-4">
                  <div>
                    <span className="absolute -left-[31px] top-1 w-3.5 h-3.5 rounded-full bg-coral border-2 border-card" />
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-coral-ink">
                        {formatDateIST(ev.eventDate)}
                      </span>
                      <Link
                        href={`/advocate/cases/${ev.case.id}`}
                        className="font-mono font-semibold text-ink underline underline-offset-2"
                      >
                        {ev.case.caseCode}
                      </Link>
                      <span className="px-2 py-0.5 rounded bg-paper border border-line font-mono text-[11px]">
                        {ev.category}
                      </span>
                      <span className="text-ink-muted">
                        {ev.sourceType === "AI_APPROVED"
                          ? "AI-Assisted (Verified)"
                          : "Manual"}
                      </span>
                      <span className="text-ink-muted">
                        · {ev.visibleToClient ? "Client Visible" : "Internal"}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm text-ink mt-1">
                      {ev.title}
                    </h3>
                    <p className="text-sm text-ink-soft mt-0.5">
                      {ev.description}
                    </p>
                    {ev.sourceDocument && (
                      <p className="text-xs font-mono text-ink-muted mt-1">
                        Source: {ev.sourceDocument.originalFileName}
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(ev.id)}
                    aria-label="Delete event"
                    className="text-coral-ink shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Case Timeline Event</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="tl-case">Case</Label>
              <select
                id="tl-case"
                value={caseId}
                onChange={(e) => setCaseId(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-line bg-white px-3 text-sm"
              >
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.caseCode} — {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tl-title">Event Title</Label>
              <Input
                id="tl-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tl-date">Event Date</Label>
                <Input
                  id="tl-date"
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tl-cat">Category</Label>
                <select
                  id="tl-cat"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as TimelineEventCategory)
                  }
                  className="h-10 w-full rounded-[10px] border border-line bg-white px-3 text-sm"
                >
                  <option value="FILING">Filing</option>
                  <option value="HEARING">Hearing</option>
                  <option value="ORDER">Order</option>
                  <option value="DOCUMENT">Document</option>
                  <option value="DEADLINE">Deadline</option>
                  <option value="EVIDENCE">Evidence</option>
                  <option value="GENERAL">General</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tl-desc">Description</Label>
              <Textarea
                id="tl-desc"
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={visibleToClient}
                onChange={(e) => setVisibleToClient(e.target.checked)}
              />
              <span>Visible to assigned clients</span>
            </label>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? "Saving..." : "Save Event"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
