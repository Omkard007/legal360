"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, Briefcase, Eye, Pencil, Search } from "lucide-react";
import {
  CASE_PRIORITY_LABELS,
  CASE_STATUS_LABELS,
  CASE_TYPE_LABELS,
  type CasePriority,
  type CaseStatus,
  type CaseType,
} from "@/types";
import {
  CasePriorityBadge,
  CaseStatusBadge,
} from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateIST } from "@/lib/utils/date";

interface CaseRow {
  id: string;
  caseCode: string;
  officialCaseNumber: string | null;
  title: string;
  caseType: CaseType;
  courtName: string;
  filingDate: string | null;
  status: CaseStatus;
  priority: CasePriority;
  updatedAt: string;
  _count: {
    documents: number;
    hearings: number;
    clients: number;
  };
}

export function CaseTable() {
  const [items, setItems] = useState<CaseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [caseType, setCaseType] = useState("");
  const [priority, setPriority] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState<"updatedAt" | "filingDate" | "title">(
    "updatedAt"
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchCases = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "10",
        sortBy,
        sortOrder,
      });
      if (search.trim()) params.set("search", search.trim());
      if (status) params.set("status", status);
      if (caseType) params.set("caseType", caseType);
      if (priority) params.set("priority", priority);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);

      const res = await fetch(`/api/cases?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = await res.json();
      setItems(json?.data?.items ?? []);
      setTotalPages(json?.data?.totalPages ?? 1);
      setTotal(json?.data?.total ?? 0);
    } finally {
      setLoading(false);
    }
  }, [page, search, status, caseType, priority, dateFrom, dateTo, sortBy, sortOrder]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchCases();
    }, 200);
    return () => clearTimeout(t);
  }, [fetchCases]);

  function toggleSort(col: "updatedAt" | "filingDate" | "title") {
    if (sortBy === col) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortOrder("asc");
    }
  }

  return (
    <div className="space-y-4">
      {/* Filters Toolbar */}
      <div className="rounded-[14px] border border-line bg-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-3" />
          <Input
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search title, case no., court..."
            className="pl-9"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="h-10 rounded-[10px] border border-line bg-white px-3 text-sm text-ink"
        >
          <option value="">All Statuses</option>
          {Object.entries(CASE_STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by type"
          value={caseType}
          onChange={(e) => {
            setPage(1);
            setCaseType(e.target.value);
          }}
          className="h-10 rounded-[10px] border border-line bg-white px-3 text-sm text-ink"
        >
          <option value="">All Categories</option>
          {Object.entries(CASE_TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by priority"
          value={priority}
          onChange={(e) => {
            setPage(1);
            setPriority(e.target.value);
          }}
          className="h-10 rounded-[10px] border border-line bg-white px-3 text-sm text-ink"
        >
          <option value="">All Priorities</option>
          {Object.entries(CASE_PRIORITY_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5">
          <Input
            type="date"
            aria-label="Filing date from"
            value={dateFrom}
            onChange={(e) => {
              setPage(1);
              setDateFrom(e.target.value);
            }}
          />
          <Input
            type="date"
            aria-label="Filing date to"
            value={dateTo}
            onChange={(e) => {
              setPage(1);
              setDateTo(e.target.value);
            }}
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-[16px] border border-line bg-card shadow-card overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Briefcase}
              title="No matching cases found"
              description="Adjust your filters or create a new legal case."
              action={
                <Button asChild variant="primary" size="sm">
                  <Link href="/advocate/cases/new">Create Case</Link>
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-paper/80 border-b border-line text-xs uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort("title")}
                      className="inline-flex items-center gap-1 font-bold hover:text-ink cursor-pointer"
                    >
                      <span>Matter</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort("filingDate")}
                      className="inline-flex items-center gap-1 font-bold hover:text-ink cursor-pointer"
                    >
                      <span>Filing Date</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Counts</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {items.map((c) => (
                  <tr key={c.id} className="hover:bg-paper/50 transition-colors">
                    <td className="py-3.5 px-4 max-w-xs">
                      <Link
                        href={`/advocate/cases/${c.id}`}
                        className="font-bold text-ink hover:text-coral-ink block truncate"
                      >
                        {c.title}
                      </Link>
                      <span className="text-xs font-mono text-ink-muted block truncate">
                        {c.caseCode}
                        {c.officialCaseNumber ? ` · ${c.officialCaseNumber}` : ""} ·{" "}
                        {c.courtName}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-ink-soft">
                      {CASE_TYPE_LABELS[c.caseType]}
                    </td>
                    <td className="py-3.5 px-4">
                      <CaseStatusBadge status={c.status} />
                    </td>
                    <td className="py-3.5 px-4">
                      <CasePriorityBadge priority={c.priority} />
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-ink-soft">
                      {formatDateIST(c.filingDate)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-ink-muted">
                      {c._count.documents}d · {c._count.hearings}h · {c._count.clients}c
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button asChild variant="secondary" size="sm">
                          <Link href={`/advocate/cases/${c.id}`} aria-label={`View ${c.title}`}>
                            <Eye className="w-3.5 h-3.5" />
                          </Link>
                        </Button>
                        <Button asChild variant="ghost" size="sm">
                          <Link
                            href={`/advocate/cases/${c.id}/edit`}
                            aria-label={`Edit ${c.title}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Link>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-line bg-paper/50 flex items-center justify-between text-xs text-ink-muted">
          <span>
            Showing page {page} of {totalPages} ({total} total cases)
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
