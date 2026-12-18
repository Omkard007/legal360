"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/page-header";
import {
  CASE_STATUS_LABELS,
  CASE_TYPE_LABELS,
  DOCUMENT_CATEGORY_LABELS,
} from "@/types";

interface SearchResultItem {
  id: string;
  caseId: string;
  documentId: string | null;
  title: string;
  caseNumber: string | null;
  courtName: string | null;
  caseType: string;
  caseStatus: string;
  documentCategory: string | null;
  legalSections: string | null;
  excerpt: string;
  matchedTerms: string[];
  relevanceScore: number;
}

interface SimilarCaseItem {
  caseId: string;
  title: string;
  caseNumber: string | null;
  courtName: string | null;
  caseType: string;
  caseStatus: string;
  relevanceScore: number;
}

export function LegalSearchWorkspace({
  initialQuery,
  cases,
}: {
  initialQuery: string;
  cases: Array<{ id: string; caseCode: string; title: string }>;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [caseType, setCaseType] = useState("");
  const [caseStatus, setCaseStatus] = useState("");
  const [courtName, setCourtName] = useState("");
  const [documentCategory, setDocumentCategory] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [selectedSourceCaseId, setSelectedSourceCaseId] = useState(
    cases[0]?.id ?? ""
  );
  const [similarCases, setSimilarCases] = useState<SimilarCaseItem[]>([]);
  const [loadingSimilar, setLoadingSimilar] = useState(false);

  const runSearch = useCallback(async () => {
    if (!query.trim()) {
      setResults([]);
      setHasSearched(false);
      return;
    }
    setSearching(true);
    setHasSearched(true);
    try {
      const params = new URLSearchParams({ q: query.trim() });
      if (caseType) params.set("caseType", caseType);
      if (caseStatus) params.set("caseStatus", caseStatus);
      if (courtName.trim()) params.set("courtName", courtName.trim());
      if (documentCategory) params.set("documentCategory", documentCategory);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);

      const res = await fetch(`/api/search?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = await res.json();
      setResults(json?.data?.results ?? []);
      setPage(1);
    } finally {
      setSearching(false);
    }
  }, [query, caseType, caseStatus, courtName, documentCategory, dateFrom, dateTo]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setHasSearched(false);
      return;
    }
    const timer = setTimeout(() => {
      runSearch();
    }, 300);
    return () => clearTimeout(timer);
  }, [query, caseType, caseStatus, courtName, documentCategory, dateFrom, dateTo, runSearch]);

  const totalPages = Math.max(1, Math.ceil(results.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedResults = results.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  async function handleFindSimilar() {
    if (!selectedSourceCaseId) return;
    setLoadingSimilar(true);
    try {
      const res = await fetch(
        `/api/search?similarToCaseId=${encodeURIComponent(selectedSourceCaseId)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const json = await res.json();
      setSimilarCases(json?.data?.similarCases ?? []);
    } finally {
      setLoadingSimilar(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-5 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch();
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-3" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search case titles, numbers, courts, legal sections, or approved summaries..."
                className="pl-10"
              />
            </div>
            <Button type="submit" variant="primary" disabled={searching}>
              {searching ? "Searching..." : "Search Records"}
            </Button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              aria-label="Filter by case type"
              value={caseType}
              onChange={(e) => setCaseType(e.target.value)}
              className="h-10 rounded-[10px] border border-line bg-white px-3 text-sm"
            >
              <option value="">All Case Types</option>
              {Object.entries(CASE_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={caseStatus}
              onChange={(e) => setCaseStatus(e.target.value)}
              className="h-10 rounded-[10px] border border-line bg-white px-3 text-sm"
            >
              <option value="">All Statuses</option>
              {Object.entries(CASE_STATUS_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by document category"
              value={documentCategory}
              onChange={(e) => setDocumentCategory(e.target.value)}
              className="h-10 rounded-[10px] border border-line bg-white px-3 text-sm"
            >
              <option value="">All Doc Categories</option>
              {Object.entries(DOCUMENT_CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>

            <Input
              value={courtName}
              onChange={(e) => setCourtName(e.target.value)}
              placeholder="Court name..."
            />

            <div className="flex gap-1.5">
              <Input
                type="date"
                aria-label="From date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
              <Input
                type="date"
                aria-label="To date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
          </div>

          <p className="text-xs text-ink-muted">
            Note: Search uses parameterized MySQL FULLTEXT indexing strictly
            scoped to your authorized cases and advocate-approved summaries.
            Encrypted confidential raw text and unverified AI outputs are
            excluded.
          </p>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-3">
          {!hasSearched ? (
            <EmptyState
              icon={Search}
              title="Enter keywords to search authorized records"
              description="Query statutory sections, court names, case numbers, or approved document summaries."
            />
          ) : results.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching authorized records"
              description="Try broader keywords or adjust the active filters."
            />
          ) : (
            <>
              {paginatedResults.map((res) => (
              <Card key={res.id}>
                <CardContent className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={
                        res.documentId
                          ? `/advocate/analysis/${res.documentId}`
                          : `/advocate/cases/${res.caseId}`
                      }
                      className="font-bold text-base text-ink hover:text-coral-ink"
                    >
                      {res.title}
                    </Link>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="default">
                        {res.documentId ? "Approved Doc" : "Case"}
                      </Badge>
                      <Badge variant="coral">
                        Score {res.relevanceScore.toFixed(2)}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-xs font-mono text-ink-muted">
                    {res.caseNumber ?? "Matter"} · {res.courtName ?? "Court"} ·{" "}
                    {res.caseType} ({res.caseStatus})
                  </p>
                  {res.excerpt && (
                    <p className="text-sm text-ink-soft leading-relaxed">
                      {res.excerpt}
                    </p>
                  )}
                  {res.matchedTerms.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {res.matchedTerms.map((term) => (
                        <span
                          key={term}
                          className="px-2 py-0.5 rounded bg-paper border border-line text-[11px] font-mono text-ink"
                        >
                          {term}
                        </span>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
              ))}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-xs text-ink-muted">
                  <span>
                    Page {safePage} of {totalPages} ({results.length} results)
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Similar Case Identification */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-coral-ink" />
              <span>Potentially Relevant Cases</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-ink-soft">
              Identify related matters within your own authorized collection
              using keyword relevance and case category.
            </p>
            <select
              aria-label="Select source case"
              value={selectedSourceCaseId}
              onChange={(e) => setSelectedSourceCaseId(e.target.value)}
              className="h-10 w-full rounded-[10px] border border-line bg-white px-3 text-sm"
            >
              {cases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.caseCode} — {c.title}
                </option>
              ))}
            </select>
            <Button
              type="button"
              variant="ink"
              className="w-full"
              disabled={!selectedSourceCaseId || loadingSimilar}
              onClick={handleFindSimilar}
            >
              {loadingSimilar ? "Matching..." : "Find Related Cases"}
            </Button>

            {similarCases.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-line">
                {similarCases.map((sim) => (
                  <Link
                    key={sim.caseId}
                    href={`/advocate/cases/${sim.caseId}`}
                    className="block p-3 rounded-[10px] border border-line bg-paper/60 hover:border-coral/40"
                  >
                    <p className="text-xs font-mono text-coral-ink font-semibold">
                      {sim.caseNumber ?? "Case"} · Score{" "}
                      {sim.relevanceScore.toFixed(2)}
                    </p>
                    <p className="text-sm font-semibold text-ink truncate">
                      {sim.title}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      {sim.courtName} · {sim.caseType}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
