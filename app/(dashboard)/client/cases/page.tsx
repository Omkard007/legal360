import Link from "next/link";
import { Briefcase } from "lucide-react";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { listClientCases } from "@/services/cases/case.service";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { CaseStatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateIST } from "@/lib/utils/date";
import { CASE_TYPE_LABELS } from "@/types";

export const dynamic = "force-dynamic";

export default async function ClientCasesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await requirePortalPageUser("CLIENT");
  const params = await searchParams;
  const q = params.q?.trim().toLowerCase() ?? "";

  const assignments = await listClientCases(user.id);
  const filtered = assignments.filter(
    ({ case: c }) =>
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.caseCode.toLowerCase().includes(q) ||
      c.courtName.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My Matters"
        title="Assigned Cases"
        description="Read-only overview of legal cases explicitly assigned to your account."
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No assigned cases found"
          description="You will only see cases after your advocate assigns your verified account."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(({ case: c }) => (
            <Card key={c.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-coral-ink">
                      {c.caseCode}
                    </span>
                    <Link
                      href={`/client/cases/${c.id}`}
                      className="block font-bold text-base text-ink hover:text-coral-ink mt-0.5"
                    >
                      {c.title}
                    </Link>
                  </div>
                  <CaseStatusBadge status={c.status} />
                </div>
                <p className="text-sm text-ink-soft line-clamp-2">
                  {c.description}
                </p>
                <div className="pt-2 border-t border-line flex items-center justify-between text-xs text-ink-muted">
                  <span>
                    {CASE_TYPE_LABELS[c.caseType]} · {c.courtName}
                  </span>
                  <span>Updated {formatDateIST(c.updatedAt)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
