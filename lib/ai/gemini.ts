import "server-only";
import { GoogleGenAI } from "@google/genai";
import {
  legalDocumentAnalysisSchema,
  type LegalDocumentAnalysis,
} from "@/lib/validation/analysis";
import {
  buildLegalAnalysisUserPrompt,
  LEGAL_ANALYSIS_PROMPT_VERSION,
  LEGAL_ANALYSIS_SYSTEM_INSTRUCTION,
} from "@/prompts/legal-analysis";
import { getGeminiModelName, isGeminiConfigured } from "@/lib/utils/env";
import { AppError } from "@/lib/utils/api-response";

const MAX_RETRIES = 2;
const REQUEST_TIMEOUT_MS = 45_000;

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

function isRetryableError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("rate limit") ||
    msg.includes("503") ||
    msg.includes("500") ||
    msg.includes("timeout") ||
    msg.includes("json")
  );
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface GeminiAnalysisResult {
  analysis: LegalDocumentAnalysis;
  modelIdentifier: string;
  promptVersion: string;
}

/**
 * Server-only Gemini legal document analyzer.
 * Validates structured JSON responses with Zod and implements bounded retries.
 * Never logs document contents or full AI payloads.
 */
export async function analyzeLegalDocumentWithGemini(params: {
  documentTitle: string;
  documentCategory: string;
  extractedText: string;
}): Promise<GeminiAnalysisResult> {
  if (!isGeminiConfigured()) {
    throw new AppError(
      "AI document analysis is unavailable because GEMINI_API_KEY is not configured.",
      503,
      "GEMINI_NOT_CONFIGURED"
    );
  }

  const apiKey = process.env.GEMINI_API_KEY!.trim();
  const modelIdentifier = getGeminiModelName();
  const ai = new GoogleGenAI({ apiKey });

  // Bound input text to avoid excessive token payloads
  const boundedText = params.extractedText.slice(0, 90_000);
  const prompt = buildLegalAnalysisUserPrompt({
    documentTitle: params.documentTitle,
    documentCategory: params.documentCategory,
    extractedText: boundedText,
  });

  let lastError: unknown = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

      try {
        const response = await ai.models.generateContent({
          model: modelIdentifier,
          contents: prompt,
          config: {
            systemInstruction: LEGAL_ANALYSIS_SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            temperature: 0.1,
            abortSignal: controller.signal,
          },
        });

        const rawText = response.text;
        if (!rawText || rawText.trim().length === 0) {
          throw new Error("Empty response received from Gemini API.");
        }

        const parsedJson = JSON.parse(extractJsonText(rawText)) as unknown;
        const validated = legalDocumentAnalysisSchema.parse(parsedJson);

        return {
          analysis: validated,
          modelIdentifier,
          promptVersion: LEGAL_ANALYSIS_PROMPT_VERSION,
        };
      } finally {
        clearTimeout(timeoutHandle);
      }
    } catch (err) {
      lastError = err;
      if (attempt < MAX_RETRIES && isRetryableError(err)) {
        await sleep(750 * (attempt + 1));
        continue;
      }
      break;
    }
  }

  const errorCode =
    lastError instanceof Error && lastError.name === "AbortError"
      ? "AI_TIMEOUT"
      : "AI_ANALYSIS_FAILED";

  throw new AppError(
    "Document analysis could not be completed at this time. Please retry shortly.",
    502,
    errorCode
  );
}
