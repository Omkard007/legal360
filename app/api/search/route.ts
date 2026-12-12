import { requireApprovedAdvocate } from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/utils/api-response";
import {
  findRelevantAuthorizedCases,
  searchAuthorizedLegalRecords,
} from "@/services/search/search.service";

export async function GET(req: Request) {
  try {
    const advocate = await requireApprovedAdvocate();
    const { searchParams } = new URL(req.url);

    const similarToCaseId = searchParams.get("similarToCaseId");
    if (similarToCaseId) {
      const similarCases = await findRelevantAuthorizedCases(
        advocate.id,
        similarToCaseId
      );
      return ok({ similarCases });
    }

    const query = searchParams.get("q")?.trim() ?? "";
    if (!query) {
      return ok({ results: [], matchedTerms: [] });
    }

    const data = await searchAuthorizedLegalRecords(advocate.id, {
      query,
      caseType: searchParams.get("caseType") || undefined,
      caseStatus: searchParams.get("caseStatus") || undefined,
      courtName: searchParams.get("courtName") || undefined,
      documentCategory: searchParams.get("documentCategory") || undefined,
      dateFrom: searchParams.get("dateFrom") || undefined,
      dateTo: searchParams.get("dateTo") || undefined,
    });

    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}
