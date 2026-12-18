import { beforeEach, describe, expect, it, vi } from "vitest";
import crypto from "node:crypto";

const mockGenerateContent = vi.fn();
const mockPrisma = {
  document: {
    findFirst: vi.fn(),
    update: vi.fn(),
  },
  documentAnalysis: {
    upsert: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    findUnique: vi.fn(),
  },
  notification: {
    create: vi.fn(),
    createMany: vi.fn(),
  },
  timelineEvent: {
    findFirst: vi.fn(),
    create: vi.fn(),
  },
  reminder: {
    findFirst: vi.fn(),
    create: vi.fn(),
  },
  documentShare: {
    findMany: vi.fn(),
  },
  caseSearchIndex: {
    upsert: vi.fn(),
    deleteMany: vi.fn(),
  },
  caseClient: {
    findUnique: vi.fn(),
  },
  auditLog: {
    create: vi.fn(),
  },
  $transaction: vi.fn(),
};

vi.mock("@google/genai", () => ({
  GoogleGenAI: vi.fn().mockImplementation(() => ({
    models: {
      generateContent: mockGenerateContent,
    },
  })),
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: mockPrisma,
}));

describe("Gemini AI Document Intelligence & Verification (Mocked SDK/DB)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GEMINI_API_KEY = "test_gemini_key_placeholder";
    process.env.GEMINI_MODEL = "gemini-2.5-flash";
    process.env.APP_ENCRYPTION_KEY = crypto.randomBytes(32).toString("hex");
  });

  it("validates structured Gemini JSON output via Zod", async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        documentType: "Court Order",
        documentTitle: "Interim Order",
        caseNumber: "CS 101/2026",
        courtName: "High Court of Delhi",
        jurisdiction: "Original Civil",
        filingDate: null,
        summary: "The court directed status quo.",
        plainLanguageSummary: "No changes may be made to the property until the next date.",
        keyPoints: [{ statement: "Status quo ordered", pageNumber: 1, supportingExcerpt: null }],
        parties: [{ name: "R. Sharma", role: "Plaintiff", pageNumber: 1 }],
        allegations: [],
        arguments: [],
        evidence: [],
        establishedFindings: [],
        legalSections: [{ act: "CPC", section: "Order 39 Rule 1", context: null, pageNumber: 1 }],
        importantDates: [],
        courtDecision: "Interim status quo granted.",
        nextHearingDate: "2027-01-20",
        timelineEvents: [],
        obligations: [],
        deadlines: [],
        keyLegalObservations: [],
        legalTerminology: [{ term: "Status quo", explanation: "Keeping things in their current state." }],
        uncertainties: [],
        sourceReferences: [],
      }),
    });

    const { analyzeLegalDocumentWithGemini } = await import("@/lib/ai/gemini");
    const res = await analyzeLegalDocumentWithGemini({
      documentTitle: "Order.pdf",
      documentCategory: "COURT_ORDER",
      extractedText: "[Page 1]\nIN THE HIGH COURT OF DELHI...",
    });

    expect(res.analysis.courtName).toBe("High Court of Delhi");
    expect(res.analysis.plainLanguageSummary).toContain("property");
    expect(res.modelIdentifier).toBe("gemini-2.5-flash");
  });

  it("rejects malformed AI responses cleanly without fabricating results", async () => {
    mockGenerateContent.mockResolvedValue({
      text: JSON.stringify({ invalidField: true }),
    });

    const { analyzeLegalDocumentWithGemini } = await import("@/lib/ai/gemini");
    await expect(
      analyzeLegalDocumentWithGemini({
        documentTitle: "Order.pdf",
        documentCategory: "COURT_ORDER",
        extractedText: "[Page 1]\nSample legal text.",
      })
    ).rejects.toMatchObject({
      code: "AI_ANALYSIS_FAILED",
      statusCode: 502,
    });
  });

  it("blocks unauthorized analysis requests from non-owning advocates", async () => {
    mockPrisma.document.findFirst.mockResolvedValue({
      id: "doc_other",
      caseId: "case_other",
      case: { id: "case_other", advocateId: "adv_owner" },
    });

    const { runDocumentAiAnalysis } = await import(
      "@/services/analysis/analysis.service"
    );
    await expect(
      runDocumentAiAnalysis({
        documentId: "doc_other",
        advocateId: "adv_intruder",
        extractedText: "Long enough extracted text for analysis validation.",
      })
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      statusCode: 403,
    });
  });

  it("prevents duplicate concurrent analysis requests with 409 ANALYSIS_IN_PROGRESS", async () => {
    mockPrisma.document.findFirst.mockResolvedValue({
      id: "doc_1",
      caseId: "case_1",
      processingStatus: "ANALYZING",
      updatedAt: new Date(),
      case: { id: "case_1", advocateId: "adv_1" },
    });

    const { runDocumentAiAnalysis } = await import(
      "@/services/analysis/analysis.service"
    );
    await expect(
      runDocumentAiAnalysis({
        documentId: "doc_1",
        advocateId: "adv_1",
        extractedText: "Long enough extracted text for analysis validation.",
      })
    ).rejects.toMatchObject({
      code: "ANALYSIS_IN_PROGRESS",
      statusCode: 409,
    });
  });

  it("preserves previous analysis and notifies advocate when a retry fails", async () => {
    mockPrisma.document.findFirst.mockResolvedValue({
      id: "doc_retry",
      originalFileName: "Petition.pdf",
      category: "PETITION",
      caseId: "case_1",
      processingStatus: "REVIEW_REQUIRED",
      updatedAt: new Date(Date.now() - 10 * 60 * 1000),
      case: { id: "case_1", advocateId: "adv_1" },
    });
    mockPrisma.$transaction.mockResolvedValue([]);
    mockGenerateContent.mockRejectedValue(new Error("429 rate limit"));

    const { runDocumentAiAnalysis } = await import(
      "@/services/analysis/analysis.service"
    );
    await expect(
      runDocumentAiAnalysis({
        documentId: "doc_retry",
        advocateId: "adv_1",
        extractedText: "Extracted text content for retry attempt.",
      })
    ).rejects.toMatchObject({
      statusCode: 502,
    });

    // Verify failure update did not clear summary/structuredAnalysis and sent failure notification
    const updateManyCall = mockPrisma.documentAnalysis.updateMany.mock.calls.at(-1)?.[0];
    expect(updateManyCall.data).not.toHaveProperty("summary");
    expect(updateManyCall.data).not.toHaveProperty("structuredAnalysis");
    expect(mockPrisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          recipientId: "adv_1",
          title: "AI analysis failed",
        }),
      })
    );
  });

  it("blocks clients from seeing unapproved AI summaries in getClientCaseDetail", async () => {
    mockPrisma.caseClient.findUnique.mockResolvedValue({
      case: {
        id: "case_1",
        caseCode: "L360-1",
        title: "Matter",
        hearings: [],
        timelineEvents: [],
      },
    });
    mockPrisma.documentShare.findMany.mockResolvedValue([
      {
        id: "share_1",
        canDownload: true,
        shareSummary: true,
        document: {
          id: "doc_1",
          documentCode: "DOC-1",
          originalFileName: "Order.pdf",
          mimeType: "application/pdf",
          fileSize: 1024,
          category: "COURT_ORDER",
          createdAt: new Date(),
          analysis: {
            summary: "Unverified draft summary",
            verificationStatus: "UNVERIFIED",
            reviewedAt: null,
          },
        },
      },
    ]);

    const { getClientCaseDetail } = await import("@/services/cases/case.service");
    const detail = await getClientCaseDetail("case_1", "client_1");
    expect(detail.permittedDocuments[0].document.approvedSummary).toBeNull();
  });

  it("creates timeline events, deadline reminders, and search index only on explicit advocate approval", async () => {
    mockPrisma.document.findFirst.mockResolvedValue({
      id: "doc_1",
      documentCode: "DOC-2026-1",
      originalFileName: "Order.pdf",
      category: "COURT_ORDER",
      caseId: "case_1",
      case: {
        id: "case_1",
        advocateId: "adv_1",
        caseCode: "L360-1",
        officialCaseNumber: "CS 10/2026",
        courtName: "High Court",
        caseType: "CIVIL",
        status: "ACTIVE",
      },
      analysis: {
        id: "an_1",
        summary: "Draft summary",
        structuredAnalysis: {
          legalSections: [{ act: "CPC", section: "Order 39" }],
          keyPoints: [{ statement: "Status quo" }],
        },
      },
    });

    mockPrisma.$transaction.mockImplementation(async (cb: (tx: unknown) => Promise<void>) => {
      await cb({
        document: { update: mockPrisma.document.update },
        documentAnalysis: { update: mockPrisma.documentAnalysis.update },
        timelineEvent: {
          findFirst: vi.fn().mockResolvedValue(null),
          create: mockPrisma.timelineEvent.create,
        },
        reminder: {
          findFirst: vi.fn().mockResolvedValue(null),
          create: mockPrisma.reminder.create,
        },
        documentShare: {
          findMany: vi.fn().mockResolvedValue([]),
        },
        caseSearchIndex: {
          upsert: mockPrisma.caseSearchIndex.upsert,
          deleteMany: mockPrisma.caseSearchIndex.deleteMany,
        },
      });
    });

    const { verifyDocumentAnalysis } = await import(
      "@/services/analysis/analysis.service"
    );
    await verifyDocumentAnalysis({
      documentId: "doc_1",
      advocateId: "adv_1",
      input: {
        decision: "APPROVED",
        summary: "Verified court order summary.",
        timelineEventsToApprove: [
          {
            title: "Interim Order Passed",
            description: "Status quo granted.",
            eventDate: "2026-12-18",
            category: "ORDER",
            visibleToClient: true,
          },
        ],
        deadlinesToApprove: [
          {
            title: "Submit Bank Guarantee",
            dueDate: "2027-01-10",
            offsetDays: 1,
          },
        ],
        publishToSearchIndex: true,
      },
    });

    expect(mockPrisma.timelineEvent.create).toHaveBeenCalledTimes(1);
    expect(mockPrisma.reminder.create).toHaveBeenCalledTimes(1);
    expect(mockPrisma.caseSearchIndex.upsert).toHaveBeenCalledTimes(1);
  });
});
