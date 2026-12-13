import { describe, expect, it } from "vitest";
import {
  legalDocumentAnalysisSchema,
  verifyAnalysisSchema,
} from "@/lib/validation/analysis";
import { onboardingSchema } from "@/lib/validation/auth";
import { buildSafeFulltextQuery } from "@/services/search/search.service";

describe("AI Structured Schema & Input Validation", () => {
  it("validates a complete structured LegalDocumentAnalysis with null scalars and empty arrays", () => {
    const validPayload = {
      documentType: "Interim Court Order",
      documentTitle: "Notice of Motion Order",
      caseNumber: null,
      courtName: "High Court of Bombay",
      jurisdiction: null,
      filingDate: null,
      summary: "The court directed status quo until the next hearing date.",
      keyPoints: [
        {
          statement: "Status quo ordered",
          pageNumber: 2,
          supportingExcerpt: "Parties shall maintain status quo.",
        },
      ],
      parties: [{ name: "ABC Builders", role: "Plaintiff", pageNumber: 1 }],
      allegations: [],
      arguments: [],
      evidence: [],
      establishedFindings: [],
      legalSections: [
        { act: "CPC", section: "Order XXXIX Rule 1", context: null, pageNumber: 2 },
      ],
      importantDates: [],
      courtDecision: "Interim status quo granted.",
      nextHearingDate: "2027-01-19",
      timelineEvents: [
        {
          title: "Interim Status Quo Order",
          description: "Court ordered status quo.",
          eventDate: "2026-12-12",
          category: "ORDER",
          pageNumber: 2,
          supportingExcerpt: null,
        },
      ],
      obligations: [],
      deadlines: [],
      uncertainties: ["Exact filing date not printed on excerpt."],
      sourceReferences: [
        { pageNumber: 2, excerpt: "Maintain status quo", topic: "Court Decision" },
      ],
    };

    const parsed = legalDocumentAnalysisSchema.parse(validPayload);
    expect(parsed.courtName).toBe("High Court of Bombay");
    expect(parsed.caseNumber).toBeNull();
    expect(parsed.timelineEvents).toHaveLength(1);
  });

  it("rejects malformed AI responses missing required summary", () => {
    expect(() =>
      legalDocumentAnalysisSchema.parse({
        documentType: "Order",
        summary: "",
      })
    ).toThrow();
  });

  it("prevents ADMIN role selection in public onboarding schema", () => {
    const attempt = onboardingSchema.safeParse({
      role: "ADMIN",
      fullName: "Unauthorized Admin",
      contactInformation: "9999999999",
    });
    expect(attempt.success).toBe(false);
  });

  it("validates advocate analysis verification payload", () => {
    const parsed = verifyAnalysisSchema.parse({
      decision: "APPROVED",
      summary: "Verified summary of the court order.",
      publishToSearchIndex: true,
    });
    expect(parsed.decision).toBe("APPROVED");
  });

  it("sanitizes MySQL FULLTEXT search queries safely", () => {
    const sanitized = buildSafeFulltextQuery(`+Section 16* "injunction" -- OR 1=1`);
    expect(sanitized).toBe("Section 16 injunction OR 1=1");
  });
});
