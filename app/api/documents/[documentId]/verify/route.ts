import { requireApprovedAdvocate } from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/utils/api-response";
import { verifyAnalysisSchema } from "@/lib/validation/analysis";
import { verifyDocumentAnalysis } from "@/services/analysis/analysis.service";

interface RouteContext {
  params: Promise<{ documentId: string }>;
}

export async function POST(req: Request, context: RouteContext) {
  try {
    const { documentId } = await context.params;
    const advocate = await requireApprovedAdvocate();
    const body = await req.json();
    const input = verifyAnalysisSchema.parse(body);

    const verified = await verifyDocumentAnalysis({
      documentId,
      advocateId: advocate.id,
      input,
    });

    return ok(verified);
  } catch (error) {
    return handleApiError(error);
  }
}
