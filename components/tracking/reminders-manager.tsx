"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BellRing, Check, Plus, Trash2 } from "lucide-react";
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
import type { ReminderType } from "@/types";

interface ReminderRow {
  id: string;
  title: string;
  description: string | null;
  reminderType: ReminderType;
  dueDate: string | Date;
  offsetDays: number;
  isCompleted: boolean;
  case: { id: string; caseCode: string; title: string } | null;
}

export function RemindersManager({
  reminders,
  cases,
}: {
  reminders: ReminderRow[];
  cases: Array<{ id: string; caseCode: string; title: string }>;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [caseId, setCaseId] = useState("");
  const [reminderType, setReminderType] = useState<ReminderType>("DEADLINE");
  const [dueDate, setDueDate] = useState("");
  const [offsetDays, setOffsetDays] = useState("1");
  const [saving, setSaving] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          caseId: caseId || null,
          reminderType,
          dueDate,
          offsetDays: Number(offsetDays),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed to create reminder.");
      toast.success("Reminder created.");
      setOpen(false);
      setTitle("");
      setDescription("");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error creating reminder.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleComplete(r: ReminderRow) {
    try {
      const res = await fetch("/api/reminders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: r.id, isCompleted: !r.isCompleted }),
      });
      if (!res.ok) throw new Error("Update failed.");
      router.refresh();
    } catch {
      toast.error("Failed to update reminder.");
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch("/api/reminders", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error("Delete failed.");
      toast.success("Reminder removed.");
      router.refresh();
    } catch {
      toast.error("Failed to remove reminder.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button type="button" variant="primary" onClick={() => setOpen(true)}>
          <Plus className="w-4 h-4" />
          <span>Add Reminder</span>
        </Button>
      </div>

      {reminders.length === 0 ? (
        <EmptyState
          icon={BellRing}
          title="No reminders configured"
          description="Create reminders for document submissions, statutory deadlines, or follow-ups."
        />
      ) : (
        <Card>
          <CardContent className="divide-y divide-line p-0">
            {reminders.map((r) => (
              <div
                key={r.id}
                className="p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleComplete(r)}
                    aria-label={
                      r.isCompleted ? "Mark incomplete" : "Mark completed"
                    }
                    className={`mt-0.5 h-5 w-5 rounded-[6px] border flex items-center justify-center shrink-0 cursor-pointer ${
                      r.isCompleted
                        ? "bg-emerald-700 border-emerald-700 text-white"
                        : "border-ink-muted hover:border-coral"
                    }`}
                  >
                    {r.isCompleted && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`font-semibold text-sm ${
                        r.isCompleted
                          ? "line-through text-ink-muted"
                          : "text-ink"
                      }`}
                    >
                      {r.title}
                    </p>
                    <p className="text-xs text-ink-soft">
                      {r.case ? `${r.case.caseCode} · ` : ""}
                      Due {formatDateIST(r.dueDate)} · Alert {r.offsetDays}{" "}
                      day(s) before · {r.reminderType}
                    </p>
                    {r.description && (
                      <p className="text-xs text-ink-muted mt-0.5">
                        {r.description}
                      </p>
                    )}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(r.id)}
                  className="text-coral-ink shrink-0"
                  aria-label="Delete reminder"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Deadline Reminder</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="rem-title">Title</Label>
              <Input
                id="rem-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. File Written Statement"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="rem-date">Due Date</Label>
                <Input
                  id="rem-date"
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rem-offset">Alert Offset</Label>
                <select
                  id="rem-offset"
                  value={offsetDays}
                  onChange={(e) => setOffsetDays(e.target.value)}
                  className="h-10 w-full rounded-[10px] border border-line bg-white px-3 text-sm"
                >
                  <option value="0">Same day</option>
                  <option value="1">1 day before</option>
                  <option value="3">3 days before</option>
                  <option value="7">7 days before</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="rem-type">Type</Label>
                <select
                  id="rem-type"
                  value={reminderType}
                  onChange={(e) =>
                    setReminderType(e.target.value as ReminderType)
                  }
                  className="h-10 w-full rounded-[10px] border border-line bg-white px-3 text-sm"
                >
                  <option value="DEADLINE">Case Deadline</option>
                  <option value="DOCUMENT_SUBMISSION">
                    Document Submission
                  </option>
                  <option value="HEARING">Upcoming Hearing</option>
                  <option value="FOLLOW_UP">Follow-up Action</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rem-case">Case (Optional)</Label>
                <select
                  id="rem-case"
                  value={caseId}
                  onChange={(e) => setCaseId(e.target.value)}
                  className="h-10 w-full rounded-[10px] border border-line bg-white px-3 text-sm"
                >
                  <option value="">General Reminder</option>
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.caseCode}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rem-desc">Notes (Optional)</Label>
              <Textarea
                id="rem-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? "Saving..." : "Create Reminder"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
