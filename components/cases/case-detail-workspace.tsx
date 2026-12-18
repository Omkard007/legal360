"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Archive,
  CalendarPlus,
  Download,
  FileSearch,
  GitCommitHorizontal,
  Lock,
  Pencil,
  Plus,
  Share2,
  Sparkles,
  Trash2,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CasePriorityBadge,
  CaseStatusBadge,
  HearingStatusBadge,
  ProcessingStatusBadge,
  VerificationStatusBadge,
} from "@/components/shared/status-badge";
import { ConfirmDialog } from "@/components/shared/ai-disclaimer-banner";
import { DocumentUploader } from "@/components/documents/document-uploader";
import { formatDateIST, formatDateTimeIST } from "@/lib/utils/date";
import {
  CASE_STATUS_LABELS,
  CASE_TYPE_LABELS,
  DOCUMENT_CATEGORY_LABELS,
  type CasePriority,
  type CaseStatus,
  type CaseType,
  type DocumentCategory,
  type DocumentProcessingStatus,
  type HearingStatus,
  type TimelineEventCategory,
  type TimelineSourceType,
  type VerificationStatus,
} from "@/types";

interface CaseDetailProps {
  detail: {
    id: string;
    caseCode: string;
    officialCaseNumber: string | null;
    title: string;
    caseType: CaseType;
    description: string;
    courtName: string;
    jurisdiction: string | null;
    filingDate: string | Date | null;
    status: CaseStatus;
    priority: CasePriority;
    opposingParty: string | null;
    privateNotes: string | null;
    createdAt: string | Date;
    updatedAt: string | Date;
    clients: Array<{
      id: string;
      clientUserId: string;
      assignedAt: string | Date;
      client: {
        id: string;
        fullName: string;
        email: string;
      };
    }>;
    documents: Array<{
      id: string;
      documentCode: string;
      originalFileName: string;
      mimeType: string;
      fileSize: number;
      category: DocumentCategory;
      processingStatus: DocumentProcessingStatus;
      createdAt: string | Date;
      analysis: {
        id: string;
        processingStatus: DocumentProcessingStatus;
        verificationStatus: VerificationStatus;
        summary: string | null;
      } | null;
      shares: Array<{
        id: string;
        clientUserId: string;
        canDownload: boolean;
        shareSummary: boolean;
      }>;
    }>;
    hearings: Array<{
      id: string;
      courtName: string;
      hearingDate: string | Date;
      hearingTime: string | null;
      purpose: string;
      privateNotes: string | null;
      status: HearingStatus;
      visibleToClient: boolean;
    }>;
    timelineEvents: Array<{
      id: string;
      title: string;
      description: string;
      eventDate: string | Date;
      category: TimelineEventCategory;
      sourceType: TimelineSourceType;
      visibleToClient: boolean;
      sourceReference: string | null;
      sourceDocument: {
        id: string;
        originalFileName: string;
        documentCode: string;
      } | null;
    }>;
    auditLogs: Array<{
      id: string;
      action: string;
      resourceType: string;
      createdAt: string | Date;
      actor: { fullName: string; role: string } | null;
    }>;
  };
  availableClients: Array<{
    id: string;
    fullName: string;
    email: string;
  }>;
  similarCases: Array<{
    caseId: string;
    title: string;
    caseNumber: string | null;
    courtName: string | null;
    caseType: string;
    caseStatus: string;
    relevanceScore: number;
  }>;
}

export function CaseDetailWorkspace({
  detail,
  availableClients,
  similarCases,
}: CaseDetailProps) {
  const router = useRouter();
  const [selectedClientToAssign, setSelectedClientToAssign] = useState(
    availableClients[0]?.id ?? ""
  );
  const [assigning, setAssigning] = useState(false);

  // Share dialog
  const [shareDocId, setShareDocId] = useState<string | null>(null);
  const [shareClientId, setShareClientId] = useState(
    detail.clients[0]?.client.id ?? ""
  );
  const [canDownload, setCanDownload] = useState(true);
  const [shareSummary, setShareSummary] = useState(true);

  // Add hearing modal
  const [hearingOpen, setHearingOpen] = useState(false);
  const [hDate, setHDate] = useState("");
  const [hTime, setHTime] = useState("10:30");
  const [hCourt, setHCourt] = useState(detail.courtName);
  const [hPurpose, setHPurpose] = useState("");
  const [hVisible, setHVisible] = useState(true);
  const [hOffset, setHOffset] = useState("1");

  // Add timeline event modal
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [tTitle, setTTitle] = useState("");
  const [tDesc, setTDesc] = useState("");
  const [tDate, setTDate] = useState("");
  const [tCat, setTCat] = useState<TimelineEventCategory>("GENERAL");
  const [tVisible, setTVisible] = useState(false);

  // Delete / Archive confirmation
  const [deleteDocId, setDeleteDocId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  async function handleQuickStatusChange(nextStatus: CaseStatus) {
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/cases/${detail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed to update status.");
      toast.success(`Case status updated to ${CASE_STATUS_LABELS[nextStatus]}.`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleArchiveCase() {
    setArchiving(true);
    try {
      const res = await fetch(`/api/cases/${detail.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to archive case.");
      toast.success("Case archived.");
      setArchiveOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Archive failed.");
    } finally {
      setArchiving(false);
    }
  }

  async function handleAssignClient() {
    if (!selectedClientToAssign) return;
    setAssigning(true);
    try {
      const res = await fetch(`/api/cases/${detail.id}/clients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientUserId: selectedClientToAssign }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed to assign client.");
      toast.success("Client assigned to case.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Assignment failed.");
    } finally {
      setAssigning(false);
    }
  }

  async function handleRemoveClient(clientUserId: string) {
    try {
      const res = await fetch(`/api/cases/${detail.id}/clients`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientUserId }),
      });
      if (!res.ok) throw new Error("Failed to remove client.");
      toast.success("Client removed and document shares revoked.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error removing client.");
    }
  }

  async function handleDownload(documentId: string) {
    try {
      const res = await fetch(`/api/documents/${documentId}/download?mode=download`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Download failed.");
      window.open(json.data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Download failed.");
    }
  }

  async function handleShareSubmit(e: React.FormEvent, revoke = false) {
    e.preventDefault();
    if (!shareDocId || !shareClientId) return;
    try {
      const res = await fetch(`/api/documents/${shareDocId}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientUserId: shareClientId,
          canDownload,
          shareSummary,
          revoke,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Share failed.");
      toast.success(revoke ? "Document access revoked." : "Document shared with client.");
      setShareDocId(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update share.");
    }
  }

  async function handleDeleteDocument() {
    if (!deleteDocId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/documents/${deleteDocId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete document.");
      toast.success("Document removed per retention policy.");
      setDeleteDocId(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleCreateHearing(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/hearings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: detail.id,
          courtName: hCourt,
          hearingDate: hDate,
          hearingTime: hTime,
          purpose: hPurpose,
          visibleToClient: hVisible,
          createReminder: true,
          reminderOffsetDays: Number(hOffset),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed to schedule hearing.");
      toast.success("Hearing scheduled and reminder created.");
      setHearingOpen(false);
      setHPurpose("");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error scheduling hearing.");
    }
  }

  async function handleCreateTimelineEvent(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/timeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: detail.id,
          title: tTitle,
          description: tDesc,
          eventDate: tDate,
          category: tCat,
          visibleToClient: tVisible,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed to add event.");
      toast.success("Timeline event recorded.");
      setTimelineOpen(false);
      setTTitle("");
      setTDesc("");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error creating event.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Case Header */}
      <div className="rounded-[18px] border border-line bg-card p-6 shadow-card space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-coral-ink bg-coral-tint px-2.5 py-1 rounded-[6px]">
                {detail.caseCode}
              </span>
              {detail.officialCaseNumber && (
                <span className="font-mono text-xs font-semibold text-ink-soft border border-line px-2.5 py-1 rounded-[6px]">
                  {detail.officialCaseNumber}
                </span>
              )}
              <CaseStatusBadge status={detail.status} />
              <CasePriorityBadge priority={detail.priority} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
              {detail.title}
            </h1>
            <p className="text-sm text-ink-soft">
              {CASE_TYPE_LABELS[detail.caseType]} · {detail.courtName}
              {detail.jurisdiction ? ` (${detail.jurisdiction})` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <select
              aria-label="Update case status"
              value={detail.status}
              disabled={updatingStatus}
              onChange={(e) =>
                handleQuickStatusChange(e.target.value as CaseStatus)
              }
              className="h-8 rounded-[10px] border border-line bg-white px-2.5 text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-coral"
            >
              {Object.entries(CASE_STATUS_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setHearingOpen(true)}
            >
              <CalendarPlus className="w-4 h-4 text-coral-ink" />
              <span>Schedule Hearing</span>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={`/advocate/cases/${detail.id}/edit`}>
                <Pencil className="w-4 h-4" />
                <span>Edit Case</span>
              </Link>
            </Button>
            {detail.status !== "ARCHIVED" && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-coral-ink"
                onClick={() => setArchiveOpen(true)}
              >
                <Archive className="w-4 h-4" />
                <span>Archive</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* 8-Tab Workspace */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="clients">
            Clients ({detail.clients.length})
          </TabsTrigger>
          <TabsTrigger value="documents">
            Documents ({detail.documents.length})
          </TabsTrigger>
          <TabsTrigger value="analysis">AI Analysis</TabsTrigger>
          <TabsTrigger value="timeline">
            Timeline ({detail.timelineEvents.length})
          </TabsTrigger>
          <TabsTrigger value="hearings">
            Hearings ({detail.hearings.length})
          </TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-8">
              <CardHeader>
                <CardTitle className="text-base">Matter Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-ink-soft leading-relaxed">
                <p>{detail.description}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-line">
                  <div>
                    <p className="text-xs font-mono text-ink-muted">FILING DATE</p>
                    <p className="font-semibold text-ink">
                      {formatDateIST(detail.filingDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-mono text-ink-muted">OPPOSING PARTY</p>
                    <p className="font-semibold text-ink">
                      {detail.opposingParty || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-mono text-ink-muted">CREATED</p>
                    <p className="font-semibold text-ink">
                      {formatDateTimeIST(detail.createdAt)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-mono text-ink-muted">LAST UPDATED</p>
                    <p className="font-semibold text-ink">
                      {formatDateTimeIST(detail.updatedAt)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle className="text-base">
                  Potentially Relevant Cases
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-ink-muted">
                  Matched across your authorized cases using MySQL FULLTEXT
                  keyword relevance and category.
                </p>
                {similarCases.length === 0 ? (
                  <p className="text-xs text-ink-soft py-4">
                    No matching related cases found yet in your collection.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {similarCases.map((sim) => (
                      <Link
                        key={sim.caseId}
                        href={`/advocate/cases/${sim.caseId}`}
                        className="block p-3 rounded-[10px] border border-line bg-paper/60 hover:border-coral/50 transition-colors"
                      >
                        <p className="text-xs font-mono text-coral-ink font-semibold">
                          {sim.caseNumber ?? "Case"}
                        </p>
                        <p className="text-sm font-semibold text-ink truncate">
                          {sim.title}
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {sim.courtName} · {sim.caseType}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Clients Tab */}
        <TabsContent value="clients" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Assign Registered Client</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row gap-3">
              <select
                value={selectedClientToAssign}
                onChange={(e) => setSelectedClientToAssign(e.target.value)}
                aria-label="Select registered client"
                className="h-10 flex-1 rounded-[10px] border border-line bg-white px-3 text-sm text-ink"
              >
                {availableClients.length === 0 ? (
                  <option value="">No active registered clients available</option>
                ) : (
                  availableClients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} ({c.email})
                    </option>
                  ))
                )}
              </select>
              <Button
                type="button"
                variant="primary"
                disabled={!selectedClientToAssign || assigning}
                onClick={handleAssignClient}
              >
                <UserPlus className="w-4 h-4" />
                <span>{assigning ? "Assigning..." : "Assign to Case"}</span>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Assigned Clients</CardTitle>
            </CardHeader>
            <CardContent>
              {detail.clients.length === 0 ? (
                <p className="text-sm text-ink-soft">
                  No clients are currently assigned to this case.
                </p>
              ) : (
                <div className="divide-y divide-line">
                  {detail.clients.map((item) => (
                    <div
                      key={item.id}
                      className="py-3 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="font-semibold text-sm text-ink">
                          {item.client.fullName}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {item.client.email} · Assigned{" "}
                          {formatDateIST(item.assignedAt)}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveClient(item.client.id)}
                        className="text-coral-ink"
                      >
                        <UserMinus className="w-4 h-4" />
                        <span>Remove</span>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents" className="space-y-6">
          <DocumentUploader
            cases={[{ id: detail.id, caseCode: detail.caseCode, title: detail.title }]}
            defaultCaseId={detail.id}
            onUploaded={() => router.refresh()}
          />

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Case Documents</CardTitle>
            </CardHeader>
            <CardContent>
              {detail.documents.length === 0 ? (
                <p className="text-sm text-ink-soft">
                  No documents uploaded for this case yet.
                </p>
              ) : (
                <div className="divide-y divide-line">
                  {detail.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/advocate/documents/${doc.id}`}
                            className="font-semibold text-sm text-ink hover:text-coral-ink truncate"
                          >
                            {doc.originalFileName}
                          </Link>
                          <ProcessingStatusBadge status={doc.processingStatus} />
                        </div>
                        <p className="text-xs font-mono text-ink-muted">
                          {doc.documentCode} ·{" "}
                          {DOCUMENT_CATEGORY_LABELS[doc.category]} ·{" "}
                          {Math.round(doc.fileSize / 1024)} KB ·{" "}
                          {doc.shares.length} client share(s)
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button asChild variant="secondary" size="sm">
                          <Link href={`/advocate/analysis/${doc.id}`}>
                            <Sparkles className="w-3.5 h-3.5 text-coral-ink" />
                            <span>Analyze / Review</span>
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
                          onClick={() => {
                            setShareDocId(doc.id);
                            setShareClientId(detail.clients[0]?.client.id ?? "");
                          }}
                          aria-label="Share document"
                        >
                          <Share2 className="w-4 h-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteDocId(doc.id)}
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
          </Card>
        </TabsContent>

        {/* AI Analysis Tab */}
        <TabsContent value="analysis" className="space-y-4">
          {detail.documents.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-ink-soft">
                Upload a document first to run PDF extraction, OCR, and Gemini
                structured legal analysis.
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {detail.documents.map((doc) => (
                <Card key={doc.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-sm truncate">
                        {doc.originalFileName}
                      </CardTitle>
                      {doc.analysis && (
                        <VerificationStatusBadge
                          status={doc.analysis.verificationStatus}
                        />
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <p className="text-ink-soft line-clamp-3">
                      {doc.analysis?.summary ||
                        "Analysis not yet generated. Open workspace to extract text and analyze."}
                    </p>
                    <Button asChild variant="ink" size="sm">
                      <Link href={`/advocate/analysis/${doc.id}`}>
                        <FileSearch className="w-3.5 h-3.5" />
                        <span>Open Split-View Workspace</span>
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Timeline Tab */}
        <TabsContent value="timeline" className="space-y-4">
          <div className="flex justify-end">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setTimelineOpen(true)}
            >
              <Plus className="w-4 h-4" />
              <span>Add Timeline Event</span>
            </Button>
          </div>
          <Card>
            <CardContent className="p-6">
              {detail.timelineEvents.length === 0 ? (
                <p className="text-sm text-ink-soft">
                  No verified timeline events yet. Add an event manually or
                  approve suggested events from AI document analysis.
                </p>
              ) : (
                <div className="relative pl-6 border-l-2 border-line space-y-6">
                  {detail.timelineEvents.map((ev) => (
                    <div key={ev.id} className="relative">
                      <span className="absolute -left-[31px] top-1 w-3.5 h-3.5 rounded-full bg-coral border-2 border-card" />
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-coral-ink">
                          {formatDateIST(ev.eventDate)}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-paper border border-line font-mono text-[11px]">
                          {ev.category}
                        </span>
                        <span className="text-ink-muted">
                          {ev.sourceType === "AI_APPROVED"
                            ? "AI-Assisted (Verified)"
                            : "Manual Entry"}
                        </span>
                        <span className="text-ink-muted">
                          · {ev.visibleToClient ? "Visible to Client" : "Internal"}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-ink mt-1">
                        {ev.title}
                      </h4>
                      <p className="text-sm text-ink-soft mt-0.5">
                        {ev.description}
                      </p>
                      {ev.sourceDocument && (
                        <p className="text-xs font-mono text-ink-muted mt-1">
                          Source: {ev.sourceDocument.originalFileName}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Hearings Tab */}
        <TabsContent value="hearings" className="space-y-4">
          <div className="flex justify-end">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setHearingOpen(true)}
            >
              <CalendarPlus className="w-4 h-4" />
              <span>Schedule Hearing</span>
            </Button>
          </div>
          <Card>
            <CardContent className="p-6">
              {detail.hearings.length === 0 ? (
                <p className="text-sm text-ink-soft">
                  No hearings scheduled for this matter.
                </p>
              ) : (
                <div className="divide-y divide-line">
                  {detail.hearings.map((h) => (
                    <div
                      key={h.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-coral-ink">
                            {formatDateIST(h.hearingDate)}
                            {h.hearingTime ? ` · ${h.hearingTime} IST` : ""}
                          </span>
                          <HearingStatusBadge status={h.status} />
                        </div>
                        <p className="font-semibold text-sm text-ink mt-1">
                          {h.purpose}
                        </p>
                        <p className="text-xs text-ink-muted">{h.courtName}</p>
                      </div>
                      <span className="text-xs text-ink-muted">
                        {h.visibleToClient ? "Visible to client" : "Private"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notes Tab */}
        <TabsContent value="notes">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base inline-flex items-center gap-2">
                  <Lock className="w-4 h-4 text-coral-ink" />
                  <span>Private Encrypted Advocate Notes</span>
                </CardTitle>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/advocate/cases/${detail.id}/edit`}>
                    Edit Notes
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="rounded-[12px] border border-line bg-paper p-4 text-sm text-ink whitespace-pre-wrap min-h-[120px]">
                {detail.privateNotes ||
                  "No private notes recorded. Notes are encrypted using AES-256-GCM and never shared with clients or administrators."}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Activity Tab */}
        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Case Audit Activity</CardTitle>
            </CardHeader>
            <CardContent>
              {detail.auditLogs.length === 0 ? (
                <p className="text-sm text-ink-soft">No recorded audit events.</p>
              ) : (
                <div className="divide-y divide-line text-xs">
                  {detail.auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="py-2.5 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-2">
                        <GitCommitHorizontal className="w-3.5 h-3.5 text-coral-ink" />
                        <span className="font-mono font-bold text-ink">
                          {log.action}
                        </span>
                        <span className="text-ink-muted">
                          by {log.actor?.fullName ?? "System"}
                        </span>
                      </div>
                      <span className="font-mono text-ink-muted">
                        {formatDateTimeIST(log.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Share Document Dialog */}
      <Dialog
        open={Boolean(shareDocId)}
        onOpenChange={(open) => !open && setShareDocId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share Document with Assigned Client</DialogTitle>
            <DialogDescription>
              Only clients explicitly assigned to this case can receive document
              access.
            </DialogDescription>
          </DialogHeader>
          {detail.clients.length === 0 ? (
            <p className="text-sm text-ink-soft py-2">
              Assign a client to this case in the Clients tab before sharing
              documents.
            </p>
          ) : (
            <form
              onSubmit={(e) => handleShareSubmit(e, false)}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="share-client">Select Assigned Client</Label>
                <select
                  id="share-client"
                  value={shareClientId}
                  onChange={(e) => setShareClientId(e.target.value)}
                  className="h-10 w-full rounded-[10px] border border-line bg-white px-3 text-sm"
                >
                  {detail.clients.map((c) => (
                    <option key={c.client.id} value={c.client.id}>
                      {c.client.fullName} ({c.client.email})
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={canDownload}
                  onChange={(e) => setCanDownload(e.target.checked)}
                />
                <span>Allow file download via signed URL</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={shareSummary}
                  onChange={(e) => setShareSummary(e.target.checked)}
                />
                <span>
                  Share advocate-approved summary (only visible once verified)
                </span>
              </label>
              <div className="flex items-center justify-between pt-2">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={(e) => handleShareSubmit(e, true)}
                >
                  Revoke Access
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Sharing Settings
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Schedule Hearing Dialog */}
      <Dialog open={hearingOpen} onOpenChange={setHearingOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Hearing</DialogTitle>
            <DialogDescription>
              Schedule a court date in Asia/Kolkata (IST) with automated
              reminders.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateHearing} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="h-date">Date</Label>
                <Input
                  id="h-date"
                  type="date"
                  required
                  value={hDate}
                  onChange={(e) => setHDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="h-time">Time (IST)</Label>
                <Input
                  id="h-time"
                  value={hTime}
                  onChange={(e) => setHTime(e.target.value)}
                  placeholder="10:30"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="h-court">Court</Label>
              <Input
                id="h-court"
                required
                value={hCourt}
                onChange={(e) => setHCourt(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="h-purpose">Purpose</Label>
              <Input
                id="h-purpose"
                required
                value={hPurpose}
                onChange={(e) => setHPurpose(e.target.value)}
                placeholder="e.g. Arguments on interim application"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="h-offset">Reminder Offset</Label>
              <select
                id="h-offset"
                value={hOffset}
                onChange={(e) => setHOffset(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-line bg-white px-3 text-sm"
              >
                <option value="0">Same day</option>
                <option value="1">1 day before</option>
                <option value="3">3 days before</option>
                <option value="7">7 days before</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={hVisible}
                onChange={(e) => setHVisible(e.target.checked)}
              />
              <span>Visible to assigned clients</span>
            </label>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setHearingOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save Hearing
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Timeline Event Dialog */}
      <Dialog open={timelineOpen} onOpenChange={setTimelineOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Case Timeline Event</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateTimelineEvent} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="t-title">Title</Label>
              <Input
                id="t-title"
                required
                value={tTitle}
                onChange={(e) => setTTitle(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="t-date">Event Date</Label>
                <Input
                  id="t-date"
                  type="date"
                  required
                  value={tDate}
                  onChange={(e) => setTDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="t-cat">Category</Label>
                <select
                  id="t-cat"
                  value={tCat}
                  onChange={(e) => setTCat(e.target.value as TimelineEventCategory)}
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
              <Label htmlFor="t-desc">Description</Label>
              <Textarea
                id="t-desc"
                required
                rows={3}
                value={tDesc}
                onChange={(e) => setTDesc(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={tVisible}
                onChange={(e) => setTVisible(e.target.checked)}
              />
              <span>Visible to assigned clients</span>
            </label>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setTimelineOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Add Event
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteDocId)}
        onOpenChange={(open) => !open && setDeleteDocId(null)}
        title="Delete Legal Document"
        description="This will remove the document from active case records, revoke client shares, and remove it from search indexes."
        confirmLabel="Delete Document"
        destructive
        loading={deleting}
        onConfirm={handleDeleteDocument}
      />

      <ConfirmDialog
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        title="Archive Legal Case"
        description={`Archiving "${detail.title}" moves its status to Archived while preserving all documents, hearings, timelines, and audit logs.`}
        confirmLabel="Archive Case"
        destructive
        loading={archiving}
        onConfirm={handleArchiveCase}
      />
    </div>
  );
}
