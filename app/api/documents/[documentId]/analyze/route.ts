import { z } from "zod";
import { requireApprovedAdvocate } from "@/lib/auth/guards";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import { analyzeDocumentRequestSchema } from "@/lib/validation/analysis";
import {
  extractDigitalPdfText,
  saveExtractedDocumentText,
} from "@/services/documents/document.service";
import { runDocumentAiAnalysis } from "@/services/analysis/analysis.service";

interface RouteContext {
  params: Promise<{ documentId: string }>;
}

const triggerSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("EXTRACT_PDF"),
  }),
  z.object({
    action: z.literal("SAVE_EXTRACTED_TEXT"),
    extractedText: analyzeDocumentRequestSchema.shape.extractedText,
    pageCount: analyzeDocumentRequestSchema.shape.pageCount,
  }),
  z.object({
    action: z.literal("ANALYZE_TEXT"),
    extractedText: analyzeDocumentRequestSchema.shape.extractedText,
    pageCount: analyzeDocumentRequestSchema.shape.pageCount,
  }),
]);

export async function POST(req: Request, context: RouteContext) {
  try {
    const { documentId } = await context.params;
    const advocate = await requireApprovedAdvocate();

    const limit = checkRateLimit(`ai:${advocate.id}`, 20, 60 * 60 * 1000);
    if (!limit.allowed) {
      throw new AppError(
        "AI analysis rate limit exceeded. Please wait before submitting additional documents.",
        429,
        "RATE_LIMITED"
      );
    }

    const body = await req.json();
    const parsed = triggerSchema.parse(body);

    if (parsed.action === "EXTRACT_PDF") {
      const extraction = await extractDigitalPdfText(documentId);
      return ok(extraction);
    }

    if (parsed.action === "SAVE_EXTRACTED_TEXT") {
      const saved = await saveExtractedDocumentText({
        documentId,
        advocateId: advocate.id,
        extractedText: parsed.extractedText,
        pageCount: parsed.pageCount,
      });
      return ok(saved);
    }

    const analysis = await runDocumentAiAnalysis({
      documentId,
      advocateId: advocate.id,
      extractedText: parsed.extractedText,
      pageCount: parsed.pageCount,
    });

    return ok(analysis);
  } catch (error) {
    return handleApiError(error);
  }
}
