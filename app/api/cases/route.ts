import type { CasePriority, CaseStatus, CaseType } from "@prisma/client";
import {
  requireActiveAccount,
  requireApprovedAdvocate,
} from "@/lib/auth/guards";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";
import {
  caseCreateSchema,
  casePriorityValues,
  caseStatusValues,
  caseTypeValues,
} from "@/lib/validation/case";
import {
  createCaseRecord,
  listAdvocateCases,
  listClientCases,
} from "@/services/cases/case.service";

export async function GET(req: Request) {
  try {
    const user = await requireActiveAccount();
    const { searchParams } = new URL(req.url);

    if (user.role === "CLIENT") {
      const assignments = await listClientCases(user.id);
      return ok({
        items: assignments.map((a) => a.case),
        total: assignments.length,
        page: 1,
        pageSize: assignments.length || 12,
        totalPages: 1,
      });
    }

    if (user.role !== "ADVOCATE") {
      throw new AppError(
        "Administrators do not have access to confidential case lists.",
        403,
        "FORBIDDEN"
      );
    }

    const advocate = await requireApprovedAdvocate();
    const rawStatus = searchParams.get("status");
    const rawType = searchParams.get("caseType");
    const rawPriority = searchParams.get("priority");
    const rawSortBy = searchParams.get("sortBy");
    const rawSortOrder = searchParams.get("sortOrder");

    const status = caseStatusValues.includes(rawStatus as CaseStatus)
      ? (rawStatus as CaseStatus)
      : undefined;
    const caseType = caseTypeValues.includes(rawType as CaseType)
      ? (rawType as CaseType)
      : undefined;
    const priority = casePriorityValues.includes(rawPriority as CasePriority)
      ? (rawPriority as CasePriority)
      : undefined;

    const result = await listAdvocateCases(advocate.id, {
      search: searchParams.get("search")?.trim() || undefined,
      status,
      caseType,
      priority,
      dateFrom: searchParams.get("dateFrom") || undefined,
      dateTo: searchParams.get("dateTo") || undefined,
      sortBy:
        rawSortBy === "createdAt" ||
        rawSortBy === "filingDate" ||
        rawSortBy === "title"
          ? rawSortBy
          : "updatedAt",
      sortOrder: rawSortOrder === "asc" ? "asc" : "desc",
      page: Number(searchParams.get("page") ?? 1),
      pageSize: Number(searchParams.get("pageSize") ?? 12),
    });

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const advocate = await requireApprovedAdvocate();
    const body = await req.json();
    const input = caseCreateSchema.parse(body);

    const created = await createCaseRecord(advocate.id, input);
    return ok(created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
