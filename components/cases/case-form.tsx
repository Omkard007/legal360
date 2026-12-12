"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  CASE_PRIORITY_LABELS,
  CASE_STATUS_LABELS,
  CASE_TYPE_LABELS,
  type CasePriority,
  type CaseStatus,
  type CaseType,
} from "@/types";

interface CaseFormInitialValues {
  id?: string;
  officialCaseNumber?: string | null;
  title?: string;
  caseType?: CaseType;
  description?: string;
  courtName?: string;
  jurisdiction?: string | null;
  filingDate?: string;
  status?: CaseStatus;
  priority?: CasePriority;
  opposingParty?: string | null;
  privateNotes?: string | null;
}

export function CaseForm({
  mode,
  initialValues,
}: {
  mode: "create" | "edit";
  initialValues?: CaseFormInitialValues;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [officialCaseNumber, setOfficialCaseNumber] = useState(
    initialValues?.officialCaseNumber ?? ""
  );
  const [caseType, setCaseType] = useState<CaseType>(
    initialValues?.caseType ?? "CIVIL"
  );
  const [status, setStatus] = useState<CaseStatus>(
    initialValues?.status ?? "ACTIVE"
  );
  const [priority, setPriority] = useState<CasePriority>(
    initialValues?.priority ?? "MEDIUM"
  );
  const [courtName, setCourtName] = useState(initialValues?.courtName ?? "");
  const [jurisdiction, setJurisdiction] = useState(
    initialValues?.jurisdiction ?? ""
  );
  const [filingDate, setFilingDate] = useState(initialValues?.filingDate ?? "");
  const [opposingParty, setOpposingParty] = useState(
    initialValues?.opposingParty ?? ""
  );
  const [description, setDescription] = useState(
    initialValues?.description ?? ""
  );
  const [privateNotes, setPrivateNotes] = useState(
    initialValues?.privateNotes ?? ""
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);

    try {
      const endpoint =
        mode === "create" ? "/api/cases" : `/api/cases/${initialValues?.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          officialCaseNumber,
          caseType,
          status,
          priority,
          courtName,
          jurisdiction,
          filingDate,
          opposingParty,
          description,
          privateNotes,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Failed to save case.");
      }

      toast.success(
        mode === "create" ? "Case created successfully." : "Case updated."
      );
      router.push(`/advocate/cases/${json.data.id}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save case.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[16px] border border-line bg-card p-6 sm:p-8 shadow-card space-y-6"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5 md:col-span-2">
          <Label htmlFor="case-title">Case Title</Label>
          <Input
            id="case-title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Deshmukh Builders v. Kulkarni Properties"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="case-official">Official Case Number (Optional)</Label>
          <Input
            id="case-official"
            value={officialCaseNumber}
            onChange={(e) => setOfficialCaseNumber(e.target.value)}
            placeholder="e.g. CS(COMM) 412/2026"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="case-filing-date">Filing Date (Optional)</Label>
          <Input
            id="case-filing-date"
            type="date"
            value={filingDate}
            onChange={(e) => setFilingDate(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="case-type">Case Category</Label>
          <select
            id="case-type"
            value={caseType}
            onChange={(e) => setCaseType(e.target.value as CaseType)}
            className="flex h-10 w-full rounded-[10px] border border-line bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-coral"
          >
            {Object.entries(CASE_TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="case-status">Case Status</Label>
          <select
            id="case-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as CaseStatus)}
            className="flex h-10 w-full rounded-[10px] border border-line bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-coral"
          >
            {Object.entries(CASE_STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="case-priority">Priority</Label>
          <select
            id="case-priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as CasePriority)}
            className="flex h-10 w-full rounded-[10px] border border-line bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-coral"
          >
            {Object.entries(CASE_PRIORITY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="case-opposing">Opposing Party (Optional)</Label>
          <Input
            id="case-opposing"
            value={opposingParty}
            onChange={(e) => setOpposingParty(e.target.value)}
            placeholder="Respondent / Defendant name"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="case-court">Court / Tribunal Name</Label>
          <Input
            id="case-court"
            required
            value={courtName}
            onChange={(e) => setCourtName(e.target.value)}
            placeholder="e.g. High Court of Delhi"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="case-jurisdiction">Jurisdiction (Optional)</Label>
          <Input
            id="case-jurisdiction"
            value={jurisdiction}
            onChange={(e) => setJurisdiction(e.target.value)}
            placeholder="e.g. Original Civil Jurisdiction, New Delhi"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="case-desc">Case Description &amp; Summary</Label>
        <Textarea
          id="case-desc"
          required
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Concise summary of the legal dispute, relief sought, and posture..."
        />
      </div>

      <div className="space-y-1.5 pt-2 border-t border-line">
        <Label htmlFor="case-notes">
          Private Advocate Strategy Notes (AES-256-GCM Encrypted · Never visible
          to clients)
        </Label>
        <Textarea
          id="case-notes"
          rows={4}
          value={privateNotes}
          onChange={(e) => setPrivateNotes(e.target.value)}
          placeholder="Internal litigation notes, witness preparation, strategy..."
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.back()}
          disabled={submitting}
        >
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={submitting}>
          <Save className="w-4 h-4" />
          <span>
            {submitting
              ? "Saving..."
              : mode === "create"
                ? "Create Case"
                : "Save Changes"}
          </span>
        </Button>
      </div>
    </form>
  );
}
