import { z } from "zod";

export const sourcedFactSchema = z.object({
  statement: z.string().trim().min(1),
  pageNumber: z.number().int().positive().nullable().optional(),
  supportingExcerpt: z.string().trim().nullable().optional(),
});

export const partySchema = z.object({
  name: z.string().trim().min(1),
  role: z.string().trim().min(1),
  pageNumber: z.number().int().positive().nullable().optional(),
});

export const legalSectionSchema = z.object({
  act: z.string().trim().min(1),
  section: z.string().trim().min(1),
  context: z.string().trim().nullable().optional(),
  pageNumber: z.number().int().positive().nullable().optional(),
});

export const importantDateSchema = z.object({
  label: z.string().trim().min(1),
  date: z.string().trim().min(1),
  pageNumber: z.number().int().positive().nullable().optional(),
  supportingExcerpt: z.string().trim().nullable().optional(),
});

export const suggestedTimelineEventSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  eventDate: z.string().trim().nullable(),
  category: z
    .enum(["FILING", "HEARING", "ORDER", "DOCUMENT", "DEADLINE", "EVIDENCE", "GENERAL"])
    .default("GENERAL"),
  pageNumber: z.number().int().positive().nullable().optional(),
  supportingExcerpt: z.string().trim().nullable().optional(),
});

export const sourceReferenceSchema = z.object({
  pageNumber: z.number().int().positive().nullable(),
  excerpt: z.string().trim().min(1),
  topic: z.string().trim().min(1),
});

export const legalTerminologySchema = z.object({
  term: z.string().trim().min(1),
  explanation: z.string().trim().min(1),
});

export const legalDocumentAnalysisSchema = z.object({
  documentType: z.string().trim().nullable(),
  documentTitle: z.string().trim().nullable(),
  caseNumber: z.string().trim().nullable(),
  courtName: z.string().trim().nullable(),
  jurisdiction: z.string().trim().nullable(),
  filingDate: z.string().trim().nullable(),
  summary: z.string().trim().min(1),
  plainLanguageSummary: z.string().trim().nullable().optional(),
  keyPoints: z.array(sourcedFactSchema).default([]),
  parties: z.array(partySchema).default([]),
  allegations: z.array(sourcedFactSchema).default([]),
  arguments: z.array(sourcedFactSchema).default([]),
  evidence: z.array(sourcedFactSchema).default([]),
  establishedFindings: z.array(sourcedFactSchema).default([]),
  legalSections: z.array(legalSectionSchema).default([]),
  importantDates: z.array(importantDateSchema).default([]),
  courtDecision: z.string().trim().nullable(),
  nextHearingDate: z.string().trim().nullable(),
  timelineEvents: z.array(suggestedTimelineEventSchema).default([]),
  obligations: z.array(sourcedFactSchema).default([]),
  deadlines: z.array(importantDateSchema).default([]),
  keyLegalObservations: z.array(sourcedFactSchema).default([]),
  legalTerminology: z.array(legalTerminologySchema).default([]),
  uncertainties: z.array(z.string().trim()).default([]),
  sourceReferences: z.array(sourceReferenceSchema).default([]),
});

export type LegalDocumentAnalysis = z.infer<typeof legalDocumentAnalysisSchema>;

export const verifyAnalysisSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]),
  summary: z.string().trim().min(10).max(5000).optional(),
  verificationNotes: z.string().trim().max(2000).optional(),
  editedAnalysis: legalDocumentAnalysisSchema.optional(),
  timelineEventsToApprove: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(200),
        description: z.string().trim().min(2).max(2000),
        eventDate: z.string().trim().min(4),
        category: z.enum([
          "FILING",
          "HEARING",
          "ORDER",
          "DOCUMENT",
          "DEADLINE",
          "EVIDENCE",
          "GENERAL",
        ]),
        visibleToClient: z.boolean().default(false),
        sourceReference: z.string().trim().max(300).optional(),
      })
    )
    .optional(),
  deadlinesToApprove: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(200),
        dueDate: z.string().trim().min(4),
        offsetDays: z.coerce.number().int().min(0).max(30).default(1),
      })
    )
    .optional(),
  publishToSearchIndex: z.boolean().default(true),
});

export const analyzeDocumentRequestSchema = z.object({
  extractedText: z
    .string()
    .trim()
    .min(30, "Extracted text is insufficient for meaningful AI analysis.")
    .max(150000, "Extracted text exceeds maximum analysis window."),
  pageCount: z.number().int().positive().max(200).optional(),
  extractionMethod: z.enum(["UNPDF", "OCR", "HYBRID"]).default("UNPDF"),
});
