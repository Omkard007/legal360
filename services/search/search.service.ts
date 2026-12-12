import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

export interface SearchFilters {
  query: string;
  caseType?: string;
  caseStatus?: string;
  courtName?: string;
  documentCategory?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface SearchResultRow {
  id: string;
  caseId: string;
  documentId: string | null;
  title: string;
  caseNumber: string | null;
  courtName: string | null;
  caseType: string;
  caseStatus: string;
  documentCategory: string | null;
  approvedSummary: string | null;
  legalSections: string | null;
  searchableContent: string | null;
  relevanceScore: number;
  updatedAt: Date;
}

/**
 * Sanitizes user input into safe MySQL FULLTEXT boolean/natural tokens.
 */
export function buildSafeFulltextQuery(raw: string): string {
  const cleaned = raw
    .replace(/[+\-><()~*"@]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned;
}

function buildExcerpt(
  text: string | null,
  queryTerms: string[],
  maxLength = 220
): string {
  if (!text) return "";
  const lower = text.toLowerCase();
  let firstIdx = -1;
  for (const term of queryTerms) {
    const idx = lower.indexOf(term.toLowerCase());
    if (idx !== -1 && (firstIdx === -1 || idx < firstIdx)) {
      firstIdx = idx;
    }
  }
  if (firstIdx === -1) {
    return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
  }
  const start = Math.max(0, firstIdx - 60);
  const end = Math.min(text.length, start + maxLength);
  const prefix = start > 0 ? "..." : "";
  const suffix = end < text.length ? "..." : "";
  return `${prefix}${text.slice(start, end)}${suffix}`;
}

/**
 * Executes parameterized MySQL FULLTEXT search scoped at the database level to the owning advocate.
 * Searches ONLY case metadata and explicitly approved summaries/legal sections in CaseSearchIndex.
 */
export async function searchAuthorizedLegalRecords(
  advocateId: string,
  filters: SearchFilters
) {
  const safeQuery = buildSafeFulltextQuery(filters.query);
  const terms = safeQuery
    .split(" ")
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  if (terms.length === 0) {
    return { results: [], matchedTerms: [] };
  }

  const conditions: Prisma.Sql[] = [
    Prisma.sql`csi.advocateId = ${advocateId}`,
    Prisma.sql`MATCH(csi.title, csi.caseNumber, csi.courtName, csi.approvedSummary, csi.legalSections, csi.searchableContent) AGAINST (${safeQuery} IN NATURAL LANGUAGE MODE)`,
  ];

  if (filters.caseType) {
    conditions.push(Prisma.sql`csi.caseType = ${filters.caseType}`);
  }
  if (filters.caseStatus) {
    conditions.push(Prisma.sql`csi.caseStatus = ${filters.caseStatus}`);
  }
  if (filters.courtName) {
    const courtPattern = `%${filters.courtName}%`;
    conditions.push(Prisma.sql`csi.courtName LIKE ${courtPattern}`);
  }
  if (filters.documentCategory) {
    conditions.push(
      Prisma.sql`csi.documentCategory = ${filters.documentCategory}`
    );
  }
  if (filters.dateFrom) {
    conditions.push(Prisma.sql`csi.updatedAt >= ${new Date(filters.dateFrom)}`);
  }
  if (filters.dateTo) {
    conditions.push(Prisma.sql`csi.updatedAt <= ${new Date(filters.dateTo)}`);
  }

  const whereClause = Prisma.join(conditions, " AND ");

  const rows = await prisma.$queryRaw<SearchResultRow[]>(Prisma.sql`
    SELECT
      csi.id,
      csi.caseId,
      csi.documentId,
      csi.title,
      csi.caseNumber,
      csi.courtName,
      csi.caseType,
      csi.caseStatus,
      csi.documentCategory,
      csi.approvedSummary,
      csi.legalSections,
      csi.searchableContent,
      csi.updatedAt,
      MATCH(csi.title, csi.caseNumber, csi.courtName, csi.approvedSummary, csi.legalSections, csi.searchableContent)
        AGAINST (${safeQuery} IN NATURAL LANGUAGE MODE) AS relevanceScore
    FROM CaseSearchIndex csi
    WHERE ${whereClause}
    ORDER BY relevanceScore DESC, csi.updatedAt DESC
    LIMIT 40
  `);

  const results = rows.map((row) => {
    const sourceText =
      row.approvedSummary || row.searchableContent || row.legalSections || "";
    const matchedTerms = terms.filter((t) =>
      `${row.title} ${row.caseNumber ?? ""} ${row.courtName ?? ""} ${sourceText}`
        .toLowerCase()
        .includes(t.toLowerCase())
    );

    return {
      id: row.id,
      caseId: row.caseId,
      documentId: row.documentId,
      title: row.title,
      caseNumber: row.caseNumber,
      courtName: row.courtName,
      caseType: row.caseType,
      caseStatus: row.caseStatus,
      documentCategory: row.documentCategory,
      legalSections: row.legalSections,
      excerpt: buildExcerpt(sourceText, matchedTerms.length ? matchedTerms : terms),
      matchedTerms,
      relevanceScore: Number(row.relevanceScore ?? 0),
      updatedAt: row.updatedAt,
    };
  });

  return { results, matchedTerms: terms };
}

/**
 * Identifies potentially relevant cases within the advocate's own authorized collection
 * using keyword relevance (MySQL FULLTEXT), case category, and approved legal sections.
 */
export async function findRelevantAuthorizedCases(
  advocateId: string,
  sourceCaseId: string
) {
  const sourceCase = await prisma.case.findFirst({
    where: { id: sourceCaseId, advocateId },
    include: {
      searchEntries: true,
    },
  });

  if (!sourceCase) return [];

  const combinedKeywords = [
    sourceCase.title,
    sourceCase.courtName,
    sourceCase.description,
    ...sourceCase.searchEntries.map((s) => s.legalSections ?? ""),
  ]
    .join(" ")
    .slice(0, 600);

  const safeQuery = buildSafeFulltextQuery(combinedKeywords);
  if (!safeQuery) return [];

  const rows = await prisma.$queryRaw<
    Array<{
      caseId: string;
      title: string;
      caseNumber: string | null;
      courtName: string | null;
      caseType: string;
      caseStatus: string;
      legalSections: string | null;
      relevanceScore: number;
    }>
  >(Prisma.sql`
    SELECT
      csi.caseId,
      MAX(csi.title) AS title,
      MAX(csi.caseNumber) AS caseNumber,
      MAX(csi.courtName) AS courtName,
      MAX(csi.caseType) AS caseType,
      MAX(csi.caseStatus) AS caseStatus,
      MAX(csi.legalSections) AS legalSections,
      MAX(
        MATCH(csi.title, csi.caseNumber, csi.courtName, csi.approvedSummary, csi.legalSections, csi.searchableContent)
        AGAINST (${safeQuery} IN NATURAL LANGUAGE MODE)
      ) + IF(MAX(csi.caseType) = ${sourceCase.caseType}, 1.5, 0) AS relevanceScore
    FROM CaseSearchIndex csi
    WHERE csi.advocateId = ${advocateId}
      AND csi.caseId <> ${sourceCaseId}
    GROUP BY csi.caseId
    HAVING relevanceScore > 0.2
    ORDER BY relevanceScore DESC
    LIMIT 5
  `);

  return rows.map((r) => ({
    ...r,
    relevanceScore: Number(r.relevanceScore ?? 0),
  }));
}
