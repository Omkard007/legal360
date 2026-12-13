"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { HearingStatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/page-header";
import { formatDateIST, toDateInputValueIST } from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";
import type { HearingStatus } from "@/types";

interface HearingRow {
  id: string;
  caseId: string;
  courtName: string;
  hearingDate: string | Date;
  hearingTime: string | null;
  purpose: string;
  privateNotes: string | null;
  status: HearingStatus;
  visibleToClient: boolean;
  case: { id: string; caseCode: string; title: string };
}

export function HearingsCalendar({
  hearings,
  cases,
}: {
  hearings: HearingRow[];
  cases: Array<{ id: string; caseCode: string; title: string; courtName: string }>;
}) {
  const router = useRouter();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [caseFilter, setCaseFilter] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<HearingRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [caseId, setCaseId] = useState(cases[0]?.id ?? "");
  const [courtName, setCourtName] = useState(cases[0]?.courtName ?? "");
  const [hearingDate, setHearingDate] = useState("");
  const [hearingTime, setHearingTime] = useState("10:30");
  const [purpose, setPurpose] = useState("");
  const [privateNotes, setPrivateNotes] = useState("");
  const [status, setStatus] = useState<HearingStatus>("SCHEDULED");
  const [visibleToClient, setVisibleToClient] = useState(true);
  const [reminderOffsetDays, setReminderOffsetDays] = useState("1");

  const filtered = hearings.filter((h) => {
    const matchesCase = !caseFilter || h.caseId === caseFilter;
    const matchesDay =
      !selectedDay || isSameDay(new Date(h.hearingDate), selectedDay);
    return matchesCase && matchesDay;
  });

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({
    start: startOfWeek(monthStart),
    end: endOfWeek(monthEnd),
  });

  function openNewDialog() {
    setEditing(null);
    setCaseId(cases[0]?.id ?? "");
    setCourtName(cases[0]?.courtName ?? "");
    setHearingDate(selectedDay ? format(selectedDay, "yyyy-MM-dd") : "");
    setHearingTime("10:30");
    setPurpose("");
    setPrivateNotes("");
    setStatus("SCHEDULED");
    setVisibleToClient(true);
    setDialogOpen(true);
  }

  function openEditDialog(h: HearingRow) {
    setEditing(h);
    setCaseId(h.caseId);
    setCourtName(h.courtName);
    setHearingDate(toDateInputValueIST(h.hearingDate));
    setHearingTime(h.hearingTime ?? "");
    setPurpose(h.purpose);
    setPrivateNotes(h.privateNotes ?? "");
    setStatus(h.status);
    setVisibleToClient(h.visibleToClient);
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const method = editing ? "PATCH" : "POST";
      const payload = editing
        ? {
            id: editing.id,
            courtName,
            hearingDate,
            hearingTime,
            purpose,
            privateNotes,
            status,
            visibleToClient,
          }
        : {
            caseId,
            courtName,
            hearingDate,
            hearingTime,
            purpose,
            privateNotes,
            status,
            visibleToClient,
            createReminder: true,
            reminderOffsetDays: Number(reminderOffsetDays),
          };

      const res = await fetch("/api/hearings", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed to save hearing.");
      toast.success(editing ? "Hearing updated." : "Hearing scheduled.");
      setDialogOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error saving hearing.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter hearings by case"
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
          {selectedDay && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setSelectedDay(null)}
            >
              Clear date ({format(selectedDay, "dd MMM")})
            </Button>
          )}
        </div>

        {cases.length > 0 && (
          <Button type="button" variant="primary" onClick={openNewDialog}>
            <Plus className="w-4 h-4" />
            <span>Schedule Hearing</span>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Month View Calendar */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">
              {format(currentMonth, "MMMM yyyy")} (IST)
            </CardTitle>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCurrentMonth(new Date())}
              >
                Today
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-mono font-bold text-ink-muted pb-2">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {days.map((day) => {
                const inMonth = isSameMonth(day, currentMonth);
                const isSelected = selectedDay ? isSameDay(day, selectedDay) : false;
                const dayHearings = hearings.filter(
                  (h) =>
                    (!caseFilter || h.caseId === caseFilter) &&
                    isSameDay(new Date(h.hearingDate), day)
                );

                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    onClick={() =>
                      setSelectedDay(isSelected ? null : day)
                    }
                    className={cn(
                      "min-h-[58px] rounded-[10px] border p-1.5 text-left transition-colors cursor-pointer flex flex-col justify-between",
                      !inMonth && "opacity-40 bg-paper/40",
                      isSelected
                        ? "border-coral bg-coral-tint/60"
                        : "border-line/70 bg-paper/30 hover:bg-paper"
                    )}
                  >
                    <span className="font-mono text-xs font-semibold text-ink">
                      {format(day, "d")}
                    </span>
                    {dayHearings.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-coral text-white font-mono text-[10px] font-bold w-fit">
                        {dayHearings.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Hearing List */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">
              {selectedDay
                ? `Hearings on ${format(selectedDay, "dd MMM yyyy")}`
                : "Hearing Schedule"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {filtered.length === 0 ? (
              <EmptyState
                icon={CalendarIcon}
                title="No hearings found"
                description="Select another date or schedule a new hearing."
              />
            ) : (
              <div className="space-y-3">
                {filtered.map((h) => (
                  <div
                    key={h.id}
                    className="p-3.5 rounded-[12px] border border-line bg-paper/60 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-coral-ink">
                        {formatDateIST(h.hearingDate)}
                        {h.hearingTime ? ` · ${h.hearingTime} IST` : ""}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <HearingStatusBadge status={h.status} />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(h)}
                          aria-label="Edit hearing"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                    <p className="font-bold text-sm text-ink">{h.purpose}</p>
                    <p className="text-xs text-ink-soft">
                      <Link
                        href={`/advocate/cases/${h.case.id}`}
                        className="font-mono underline underline-offset-2"
                      >
                        {h.case.caseCode}
                      </Link>{" "}
                      · {h.courtName}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Hearing" : "Schedule New Hearing"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            {!editing && (
              <div className="space-y-1.5">
                <Label htmlFor="hc-case">Case</Label>
                <select
                  id="hc-case"
                  value={caseId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setCaseId(id);
                    const found = cases.find((c) => c.id === id);
                    if (found) setCourtName(found.courtName);
                  }}
                  className="h-10 w-full rounded-[10px] border border-line bg-white px-3 text-sm"
                >
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.caseCode} — {c.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="hc-date">Date</Label>
                <Input
                  id="hc-date"
                  type="date"
                  required
                  value={hearingDate}
                  onChange={(e) => setHearingDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hc-time">Time (IST)</Label>
                <Input
                  id="hc-time"
                  value={hearingTime}
                  onChange={(e) => setHearingTime(e.target.value)}
                  placeholder="10:30"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hc-court">Court</Label>
              <Input
                id="hc-court"
                required
                value={courtName}
                onChange={(e) => setCourtName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hc-purpose">Purpose</Label>
              <Input
                id="hc-purpose"
                required
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="hc-status">Status</Label>
                <select
                  id="hc-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as HearingStatus)}
                  className="h-10 w-full rounded-[10px] border border-line bg-white px-3 text-sm"
                >
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="ADJOURNED">Adjourned</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>

              {!editing && (
                <div className="space-y-1.5">
                  <Label htmlFor="hc-offset">Reminder Offset</Label>
                  <select
                    id="hc-offset"
                    value={reminderOffsetDays}
                    onChange={(e) => setReminderOffsetDays(e.target.value)}
                    className="h-10 w-full rounded-[10px] border border-line bg-white px-3 text-sm"
                  >
                    <option value="0">Same day</option>
                    <option value="1">1 day before</option>
                    <option value="3">3 days before</option>
                    <option value="7">7 days before</option>
                  </select>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hc-notes">Private Notes (Encrypted)</Label>
              <Textarea
                id="hc-notes"
                rows={2}
                value={privateNotes}
                onChange={(e) => setPrivateNotes(e.target.value)}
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
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? "Saving..." : "Save Hearing"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
