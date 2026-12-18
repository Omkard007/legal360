"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CheckCircle2,
  Copy,
  FileSearch,
  Loader2,
  RotateCcw,
  ScanText,
  ShieldCheck,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ProcessingStatusBadge,
  VerificationStatusBadge,
} from "@/components/shared/status-badge";
import { AiDisclaimerBanner } from "@/components/shared/ai-disclaimer-banner";
import { extractTextWithBrowserOcr } from "@/lib/ocr/browser-ocr";
import type { LegalDocumentAnalysis } from "@/lib/validation/analysis";
import type { DocumentProcessingStatus, VerificationStatus } from "@/types";

interface SplitAnalysisProps {
  document: {
    id: string;
    documentCode: string;
    originalFileName: string;
    mimeType: string;
    category: string;
    processingStatus: DocumentProcessingStatus;
    pageCount: number | null;
    case: { id: string; caseCode: string; title: string };
  };
  signedPreviewUrl: string | null;
  geminiConfigured?: boolean;
  initialExtractedText: string | null;
  initialAnalysis: {
    summary: string | null;
    structuredAnalysis: LegalDocumentAnalysis | null;
    advocateEditedAnalysis: LegalDocumentAnalysis | null;
    processingStatus: DocumentProcessingStatus;
    verificationStatus: VerificationStatus;
    verificationNotes: string | null;
    modelIdentifier: string | null;
    errorMessage: string | null;
  } | null;
}

export function SplitAnalysisWorkspace({
  document,
  signedPreviewUrl,
  geminiConfigured = false,
  initialExtractedText,
  initialAnalysis,
}: SplitAnalysisProps) {
  const router = useRouter();
  const [zoom, setZoom] = useState(100);
  const [extractedText, setExtractedText] = useState(
    initialExtractedText ?? ""
  );
  const [extracting, setExtracting] = useState(false);
  const [ocrProgress, setOcrProgress] = useState<string | null>(null);
  const [ocrPercent, setOcrPercent] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const effectiveStructured =
    initialAnalysis?.advocateEditedAnalysis ??
    initialAnalysis?.structuredAnalysis ??
    null;

  const [editableSummary, setEditableSummary] = useState(
    initialAnalysis?.summary ?? effectiveStructured?.summary ?? ""
  );
  const [verificationNotes, setVerificationNotes] = useState(
    initialAnalysis?.verificationNotes ?? ""
  );
  const [selectedTimelineIndices, setSelectedTimelineIndices] = useState<
    number[]
  >([]);
  const [selectedDeadlineIndices, setSelectedDeadlineIndices] = useState<
    number[]
  >([]);
  const [publishToSearch, setPublishToSearch] = useState(true);

  async function handleExtractDigitalPdf() {
    setExtracting(true);
    try {
      const res = await fetch(`/api/documents/${document.id}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "EXTRACT_PDF" }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "PDF extraction failed.");
      }

      if (json.data.needsOcr) {
        toast.info(
          "This PDF appears scanned or image-based. Run Browser OCR to extract text."
        );
      } else {
        setExtractedText(json.data.extractedText);
        toast.success(
          `Extracted text across ${json.data.pageCount} page(s).`
        );
      }
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Extraction error.");
    } finally {
      setExtracting(false);
    }
  }

  async function handleRunBrowserOcr() {
    setExtracting(true);
    setOcrPercent(5);
    setOcrProgress("Requesting secure preview URL...");

    try {
      const urlRes = await fetch(
        `/api/documents/${document.id}/download?mode=preview`
      );
      const urlJson = await urlRes.json();
      if (!urlRes.ok || !urlJson?.data?.signedUrl) {
        throw new Error("Could not obtain secure document stream for OCR.");
      }

      const result = await extractTextWithBrowserOcr({
        fileUrl: urlJson.data.signedUrl,
        mimeType: document.mimeType,
        onProgress: (upd) => {
          setOcrPercent(upd.percent);
          setOcrProgress(upd.message);
        },
      });

      setExtractedText(result.text);

      // Persist OCR text securely in encrypted storage
      const saveRes = await fetch(`/api/documents/${document.id}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SAVE_EXTRACTED_TEXT",
          extractedText: result.text,
          pageCount: result.pageCount,
        }),
      });
      if (saveRes.ok) {
        toast.success(`OCR completed and saved for ${result.pageCount} page(s).`);
        router.refresh();
      } else {
        toast.success(
          `OCR completed for ${result.pageCount} page(s). Review text below.`
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "OCR failed.");
    } finally {
      setExtracting(false);
      setTimeout(() => {
        setOcrProgress(null);
        setOcrPercent(0);
      }, 1000);
    }
  }

  async function handleSaveExtractedText() {
    if (extractedText.trim().length < 30) {
      toast.error("Extracted text must be at least 30 characters.");
      return;
    }
    setExtracting(true);
    try {
      const res = await fetch(`/api/documents/${document.id}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SAVE_EXTRACTED_TEXT",
          extractedText,
          pageCount: document.pageCount ?? undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Save failed.");
      toast.success("Extracted text saved securely.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save text.");
    } finally {
      setExtracting(false);
    }
  }

  async function handleRunAiAnalysis() {
    if (extractedText.trim().length < 30) {
      toast.error(
        "Extract text from the document (via PDF extractor or OCR) before running AI analysis."
      );
      return;
    }

    setAnalyzing(true);
    try {
      const res = await fetch(`/api/documents/${document.id}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ANALYZE_TEXT",
          extractedText,
          pageCount: document.pageCount ?? undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "AI analysis failed.");
      }

      setEditableSummary(json.data.summary ?? "");
      toast.success(
        "Gemini analysis complete. Marked as Unverified until you review and approve."
      );
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleVerify(decision: "APPROVED" | "REJECTED") {
    setVerifying(true);
    try {
      const timelineEventsToApprove =
        decision === "APPROVED" && effectiveStructured?.timelineEvents
          ? effectiveStructured.timelineEvents
              .filter((_, idx) => selectedTimelineIndices.includes(idx))
              .filter((ev) => Boolean(ev.eventDate))
              .map((ev) => ({
                title: ev.title,
                description: ev.description,
                eventDate: ev.eventDate!,
                category: ev.category,
                visibleToClient: false,
                sourceReference: ev.pageNumber
                  ? `${document.documentCode} (Page ${ev.pageNumber})`
                  : document.documentCode,
              }))
          : [];

      const deadlinesToApprove =
        decision === "APPROVED" && effectiveStructured?.deadlines
          ? effectiveStructured.deadlines
              .filter((_, idx) => selectedDeadlineIndices.includes(idx))
              .filter((dl) => Boolean(dl.date))
              .map((dl) => ({
                title: dl.label,
                dueDate: dl.date,
                offsetDays: 1,
              }))
          : [];

      const res = await fetch(`/api/documents/${document.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          summary: editableSummary,
          verificationNotes,
          timelineEventsToApprove,
          deadlinesToApprove,
          publishToSearchIndex: publishToSearch,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Verification failed.");
      }

      toast.success(
        decision === "APPROVED"
          ? "Analysis approved and verified."
          : "Analysis marked for revision."
      );
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Verification error.");
    } finally {
      setVerifying(false);
    }
  }

  function toggleTimelineSelection(idx: number) {
    setSelectedTimelineIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  }

  return (
    <div className="space-y-5">
      <AiDisclaimerBanner />

      {/* Top Action Bar */}
      <div className="rounded-[14px] border border-line bg-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <ProcessingStatusBadge status={document.processingStatus} />
          {initialAnalysis && (
            <VerificationStatusBadge
              status={initialAnalysis.verificationStatus}
            />
          )}
          {initialAnalysis?.modelIdentifier && (
            <span className="font-mono text-xs text-ink-muted">
              Model: {initialAnalysis.modelIdentifier}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {document.mimeType === "application/pdf" && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={extracting}
              onClick={handleExtractDigitalPdf}
            >
              {extracting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileSearch className="w-3.5 h-3.5" />
              )}
              <span>Extract PDF Text</span>
            </Button>
          )}

          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={extracting}
            onClick={handleRunBrowserOcr}
          >
            <ScanText className="w-3.5 h-3.5 text-coral-ink" />
            <span>Run OCR</span>
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={
              !geminiConfigured || analyzing || extractedText.trim().length < 30
            }
            onClick={handleRunAiAnalysis}
          >
            {analyzing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : effectiveStructured ? (
              <RotateCcw className="w-3.5 h-3.5" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>
              {analyzing
                ? "Analyzing..."
                : effectiveStructured
                  ? "Retry Analysis"
                  : "Analyze Document"}
            </span>
          </Button>
        </div>
      </div>

      {ocrProgress && (
        <div className="rounded-[12px] border border-line bg-card p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-ink">{ocrProgress}</span>
            <span className="font-mono text-coral-ink">{ocrPercent}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-paper-deep overflow-hidden">
            <div
              className="h-full bg-coral transition-all duration-200"
              style={{ width: `${ocrPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Panel: Preview + Extracted Text */}
        <Card className="xl:col-span-6">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base">Source Document &amp; Text</CardTitle>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setZoom((z) => Math.max(75, z - 25))}
                aria-label="Zoom out"
              >
                <ZoomOut className="w-4 h-4" />
              </Button>
              <span className="font-mono text-xs px-1">{zoom}%</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setZoom((z) => Math.min(150, z + 25))}
                aria-label="Zoom in"
              >
                <ZoomIn className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="preview">
              <TabsList>
                <TabsTrigger value="preview">Original Preview</TabsTrigger>
                <TabsTrigger value="text">
                  Extracted Text ({extractedText.length} chars)
                </TabsTrigger>
              </TabsList>

              <TabsContent value="preview">
                {!signedPreviewUrl ? (
                  <div className="rounded-[12px] border border-dashed border-line bg-paper p-8 text-center text-sm text-ink-soft">
                    Private preview unavailable. Configure Supabase Storage
                    credentials or paste text in the Extracted Text tab for
                    testing.
                  </div>
                ) : (
                  <div className="overflow-auto max-h-[680px] rounded-[12px] border border-line bg-paper p-2">
                    <div
                      style={{
                        transform: `scale(${zoom / 100})`,
                        transformOrigin: "top left",
                        width: `${100 / (zoom / 100)}%`,
                      }}
                    >
                      {document.mimeType === "application/pdf" ? (
                        <iframe
                          src={signedPreviewUrl}
                          title={document.originalFileName}
                          className="w-full h-[640px] rounded-lg bg-white"
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={signedPreviewUrl}
                          alt={document.originalFileName}
                          className="mx-auto max-h-[640px] object-contain"
                        />
                      )}
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="text" className="space-y-2">
                <Textarea
                  rows={22}
                  value={extractedText}
                  onChange={(e) => setExtractedText(e.target.value)}
                  placeholder="Extracted document text with [Page N] markers will appear here..."
                  className="font-mono text-xs leading-relaxed"
                />
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={extracting || extractedText.trim().length < 30}
                    onClick={handleSaveExtractedText}
                  >
                    Save Extracted Text
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Right Panel: Structured Intelligence & Verification */}
        <Card className="xl:col-span-6">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base">
              Structured Legal Intelligence
            </CardTitle>
            {editableSummary && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(editableSummary);
                  toast.success("Summary copied.");
                }}
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Summary</span>
              </Button>
            )}
          </CardHeader>

          <CardContent className="space-y-6">
            {initialAnalysis?.errorMessage && (
              <div className="p-3 rounded-[10px] border border-red-300 bg-red-50 text-xs text-coral-ink">
                Last error: {initialAnalysis.errorMessage}
              </div>
            )}

            {!effectiveStructured ? (
              <div className="space-y-4">
                <div className="rounded-[12px] border border-dashed border-line bg-paper/60 p-6 text-center space-y-2">
                  <Sparkles className="w-7 h-7 text-coral-ink mx-auto" />
                  <p className="font-bold text-sm text-ink">
                    {geminiConfigured
                      ? "No AI analysis generated yet"
                      : "AI Analysis Not Configured"}
                  </p>
                  <p className="text-xs text-ink-soft max-w-md mx-auto">
                    {geminiConfigured
                      ? "Extract text from the PDF or run Browser OCR first, then click Analyze Document to generate a structured legal review."
                      : "Gemini AI integration is scheduled for the final sprint (GEMINI_API_KEY not configured). PDF text extraction and Browser OCR remain fully functional."}
                  </p>
                </div>

                {!geminiConfigured && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {[
                      "Document Summary",
                      "Document Classification",
                      "Parties Involved",
                      "Important Dates",
                      "Legal Sections",
                      "Key Findings",
                      "Advocate Review",
                      "Approved Client Summary",
                    ].map((section) => (
                      <div
                        key={section}
                        className="p-3 rounded-[10px] border border-line bg-paper/40 text-ink-muted flex items-center justify-between"
                      >
                        <span className="font-semibold text-ink">{section}</span>
                        <span className="font-mono text-[10px]">Pending AI</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-5 text-sm">
                {/* Summary Editor */}
                <div className="space-y-1.5">
                  <Label htmlFor="ai-summary">
                    Document Summary (Review &amp; Edit Before Approval)
                  </Label>
                  <Textarea
                    id="ai-summary"
                    rows={4}
                    value={editableSummary}
                    onChange={(e) => setEditableSummary(e.target.value)}
                  />
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-[10px] bg-paper border border-line">
                    <p className="font-mono text-ink-muted">COURT / FORUM</p>
                    <p className="font-semibold text-ink mt-0.5">
                      {effectiveStructured.courtName ?? "Not specified"}
                    </p>
                  </div>
                  <div className="p-3 rounded-[10px] bg-paper border border-line">
                    <p className="font-mono text-ink-muted">CASE NUMBER</p>
                    <p className="font-mono font-semibold text-ink mt-0.5">
                      {effectiveStructured.caseNumber ?? "Not specified"}
                    </p>
                  </div>
                  <div className="p-3 rounded-[10px] bg-paper border border-line">
                    <p className="font-mono text-ink-muted">FILING DATE</p>
                    <p className="font-semibold text-ink mt-0.5">
                      {effectiveStructured.filingDate ?? "Not specified"}
                    </p>
                  </div>
                  <div className="p-3 rounded-[10px] bg-paper border border-line">
                    <p className="font-mono text-ink-muted">NEXT HEARING</p>
                    <p className="font-semibold text-coral-ink mt-0.5">
                      {effectiveStructured.nextHearingDate ?? "Not specified"}
                    </p>
                  </div>
                </div>

                {/* Court Decision */}
                {effectiveStructured.courtDecision && (
                  <div className="p-3.5 rounded-[10px] border border-emerald-300 bg-emerald-50/70 space-y-1">
                    <p className="text-[11px] font-mono font-bold uppercase text-emerald-900">
                      Court Decision / Order
                    </p>
                    <p className="text-xs sm:text-sm text-emerald-950">
                      {effectiveStructured.courtDecision}
                    </p>
                  </div>
                )}

                {/* Parties & Legal Sections */}
                {effectiveStructured.parties.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-mono font-bold uppercase text-ink-muted">
                      Parties Involved
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {effectiveStructured.parties.map((p, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-[8px] border border-line bg-paper text-xs"
                        >
                          <strong>{p.name}</strong> ({p.role})
                          {p.pageNumber ? ` · p.${p.pageNumber}` : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {effectiveStructured.legalSections.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-mono font-bold uppercase text-ink-muted">
                      Legal Sections Referenced
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {effectiveStructured.legalSections.map((s, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-[8px] border border-coral/30 bg-coral-tint/50 text-xs font-mono text-coral-ink"
                        >
                          {s.act} — {s.section}
                          {s.pageNumber ? ` (p.${s.pageNumber})` : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Key Points & Findings */}
                {effectiveStructured.establishedFindings.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-mono font-bold uppercase text-ink-muted">
                      Established Findings
                    </p>
                    <ul className="space-y-1.5 text-xs">
                      {effectiveStructured.establishedFindings.map((f, idx) => (
                        <li
                          key={idx}
                          className="p-2.5 rounded-[8px] border border-line bg-paper"
                        >
                          {f.statement}
                          {f.pageNumber && (
                            <span className="ml-1.5 font-mono text-coral-ink">
                              [Page {f.pageNumber}]
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {effectiveStructured.allegations.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-mono font-bold uppercase text-ink-muted">
                      Allegations / Claims
                    </p>
                    <ul className="space-y-1.5 text-xs">
                      {effectiveStructured.allegations.map((a, idx) => (
                        <li
                          key={idx}
                          className="p-2.5 rounded-[8px] border border-line bg-paper/60"
                        >
                          {a.statement}
                          {a.pageNumber && (
                            <span className="ml-1.5 font-mono text-ink-muted">
                              [Page {a.pageNumber}]
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Plain-Language Summary */}
                {effectiveStructured.plainLanguageSummary && (
                  <div className="p-3.5 rounded-[10px] border border-line bg-paper space-y-1">
                    <p className="text-[11px] font-mono font-bold uppercase text-ink-muted">
                      Client-Friendly Plain-Language Summary
                    </p>
                    <p className="text-xs sm:text-sm text-ink leading-relaxed">
                      {effectiveStructured.plainLanguageSummary}
                    </p>
                  </div>
                )}

                {/* Arguments & Evidence */}
                {effectiveStructured.arguments.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-mono font-bold uppercase text-ink-muted">
                      Arguments / Submissions
                    </p>
                    <ul className="space-y-1.5 text-xs">
                      {effectiveStructured.arguments.map((arg, idx) => (
                        <li
                          key={idx}
                          className="p-2.5 rounded-[8px] border border-line bg-paper/60"
                        >
                          {arg.statement}
                          {arg.pageNumber && (
                            <span className="ml-1.5 font-mono text-ink-muted">
                              [Page {arg.pageNumber}]
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {effectiveStructured.evidence.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-mono font-bold uppercase text-ink-muted">
                      Evidence Referenced
                    </p>
                    <ul className="space-y-1.5 text-xs">
                      {effectiveStructured.evidence.map((evd, idx) => (
                        <li
                          key={idx}
                          className="p-2.5 rounded-[8px] border border-line bg-paper/60"
                        >
                          {evd.statement}
                          {evd.pageNumber && (
                            <span className="ml-1.5 font-mono text-ink-muted">
                              [Page {evd.pageNumber}]
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Deadlines (Select to Create Reminders) */}
                {effectiveStructured.deadlines.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-line">
                    <p className="text-xs font-mono font-bold uppercase text-ink-muted">
                      Extracted Deadlines (Select to Create Reminders)
                    </p>
                    <div className="space-y-2">
                      {effectiveStructured.deadlines.map((dl, idx) => (
                        <label
                          key={idx}
                          className="flex items-start gap-2.5 p-3 rounded-[10px] border border-line bg-paper/60 cursor-pointer text-xs"
                        >
                          <input
                            type="checkbox"
                            checked={selectedDeadlineIndices.includes(idx)}
                            onChange={() =>
                              setSelectedDeadlineIndices((prev) =>
                                prev.includes(idx)
                                  ? prev.filter((i) => i !== idx)
                                  : [...prev, idx]
                              )
                            }
                            className="mt-0.5"
                          />
                          <div>
                            <p className="font-bold text-ink">
                              {dl.label}{" "}
                              <span className="font-mono font-normal text-coral-ink">
                                ({dl.date})
                              </span>
                            </p>
                            {dl.supportingExcerpt && (
                              <p className="text-ink-soft mt-0.5">
                                {dl.supportingExcerpt}
                              </p>
                            )}
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Source References */}
                {effectiveStructured.sourceReferences.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-line">
                    <p className="text-xs font-mono font-bold uppercase text-ink-muted">
                      Source References
                    </p>
                    <ul className="space-y-1 text-xs text-ink-soft">
                      {effectiveStructured.sourceReferences.map((ref, idx) => (
                        <li key={idx}>
                          <strong className="text-ink">{ref.topic}</strong>
                          {ref.pageNumber ? ` (Page ${ref.pageNumber})` : ""}:{" "}
                          &ldquo;{ref.excerpt}&rdquo;
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Uncertainties */}
                {effectiveStructured.uncertainties.length > 0 && (
                  <div className="p-3 rounded-[10px] border border-amber-300 bg-amber-50/70 space-y-1">
                    <p className="text-[11px] font-mono font-bold uppercase text-amber-900">
                      Ambiguities / Missing Information
                    </p>
                    <ul className="list-disc pl-4 text-xs text-amber-950 space-y-0.5">
                      {effectiveStructured.uncertainties.map((u, idx) => (
                        <li key={idx}>{u}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Timeline Suggestions */}
                {effectiveStructured.timelineEvents.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-line">
                    <p className="text-xs font-mono font-bold uppercase text-ink-muted">
                      Suggested Case Timeline Events (Select to Approve)
                    </p>
                    <div className="space-y-2">
                      {effectiveStructured.timelineEvents.map((ev, idx) => (
                        <label
                          key={idx}
                          className="flex items-start gap-2.5 p-3 rounded-[10px] border border-line bg-paper/60 cursor-pointer text-xs"
                        >
                          <input
                            type="checkbox"
                            disabled={!ev.eventDate}
                            checked={selectedTimelineIndices.includes(idx)}
                            onChange={() => toggleTimelineSelection(idx)}
                            className="mt-0.5"
                          />
                          <div>
                            <p className="font-bold text-ink">
                              {ev.title}{" "}
                              <span className="font-mono font-normal text-coral-ink">
                                ({ev.eventDate ?? "No date"})
                              </span>
                            </p>
                            <p className="text-ink-soft mt-0.5">
                              {ev.description}
                            </p>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Advocate Verification Controls */}
                <div className="space-y-3 pt-4 border-t border-line">
                  <div className="space-y-1.5">
                    <Label htmlFor="ver-notes">
                      Verification Notes (Optional)
                    </Label>
                    <Textarea
                      id="ver-notes"
                      rows={2}
                      value={verificationNotes}
                      onChange={(e) => setVerificationNotes(e.target.value)}
                      placeholder="Record corrections or confirmation remarks..."
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs text-ink">
                    <input
                      type="checkbox"
                      checked={publishToSearch}
                      onChange={(e) => setPublishToSearch(e.target.checked)}
                    />
                    <span>
                      Publish approved summary &amp; legal sections to MySQL
                      FULLTEXT search index
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={verifying}
                      onClick={() => handleVerify("REJECTED")}
                    >
                      Mark Revision Needed
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      disabled={verifying || editableSummary.trim().length < 10}
                      onClick={() => handleVerify("APPROVED")}
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>
                        {verifying
                          ? "Saving..."
                          : "Approve Analysis & Add Selected Events"}
                      </span>
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-between text-xs text-ink-muted">
        <Link
          href={`/advocate/cases/${document.case.id}`}
          className="hover:text-ink underline underline-offset-4"
        >
          ← Back to Case {document.case.caseCode}
        </Link>
        <span className="inline-flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
          Encrypted extraction &amp; human verification workflow
        </span>
      </div>
    </div>
  );
}
