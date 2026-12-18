import Link from "next/link";
import {
  Activity,
  AlertCircle,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileSearch,
  FileText,
  FolderPlus,
  Plus,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { formatDateIST, formatDateTimeIST } from "@/lib/utils/date";
import { PageHeader, StatCard, EmptyState } from "@/components/shared/page-header";
import {
  CaseStatusBadge,
  CasePriorityBadge,
  ProcessingStatusBadge,
} from "@/components/shared/status-badge";
import { AdvocateDashboardCharts } from "@/components/dashboard/advocate-charts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CASE_STATUS_LABELS, CASE_TYPE_LABELS } from "@/types";
import { processDueReminders } from "@/services/notifications/notification.service";

export const dynamic = "force-dynamic";

export default async function AdvocateDashboardPage() {
  const user = await requirePortalPageUser("ADVOCATE");
  await processDueReminders(user.id);

  const now = new Date();

  const [
    cases,
    totalClients,
    totalDocuments,
    upcomingHearings,
    pendingDocReviews,
    overdueReminders,
    recentDocuments,
    pendingReminders,
    recentActivity,
  ] = await Promise.all([
    prisma.case.findMany({
      where: { advocateId: user.id },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        caseCode: true,
        title: true,
        caseType: true,
        courtName: true,
        status: true,
        priority: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.clientContact.count({
      where: { advocateId: user.id },
    }),
    prisma.document.count({
      where: {
        case: { advocateId: user.id },
        deletedAt: null,
      },
    }),
    prisma.hearing.findMany({
      where: {
        case: { advocateId: user.id },
        status: "SCHEDULED",
        hearingDate: { gte: now },
      },
      include: {
        case: { select: { id: true, caseCode: true, title: true } },
      },
      orderBy: { hearingDate: "asc" },
      take: 5,
    }),
    prisma.documentAnalysis.count({
      where: {
        document: { case: { advocateId: user.id }, deletedAt: null },
        verificationStatus: "UNVERIFIED",
        processingStatus: "REVIEW_REQUIRED",
      },
    }),
    prisma.reminder.count({
      where: {
        userId: user.id,
        isCompleted: false,
        dueDate: { lt: now },
      },
    }),
    prisma.document.findMany({
      where: {
        case: { advocateId: user.id },
        deletedAt: null,
      },
      include: {
        case: { select: { id: true, caseCode: true, title: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.reminder.findMany({
      where: {
        userId: user.id,
        isCompleted: false,
      },
      include: {
        case: { select: { id: true, caseCode: true, title: true } },
      },
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
    prisma.auditLog.findMany({
      where: { actorId: user.id },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const totalCases = cases.length;
  const activeCases = cases.filter((c) => c.status === "ACTIVE").length;
  const pendingCases = cases.filter((c) => c.status === "PENDING").length;
  const closedCases = cases.filter((c) => c.status === "CLOSED").length;

  const statusOrder = ["ACTIVE", "PENDING", "DRAFT", "ON_HOLD", "CLOSED", "ARCHIVED"] as const;
  const statusDistribution = statusOrder.map((st) => ({
    status: st,
    label: CASE_STATUS_LABELS[st],
    count: cases.filter((c) => c.status === st).length,
  }));

  // Monthly activity over the last 6 months
  const monthBuckets = new Map<string, { month: string; cases: number }>();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
    monthBuckets.set(key, { month: label, cases: 0 });
  }
  for (const c of cases) {
    const key = `${c.createdAt.getFullYear()}-${String(c.createdAt.getMonth() + 1).padStart(2, "0")}`;
    const bucket = monthBuckets.get(key);
    if (bucket) bucket.cases += 1;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={`Advocate Workspace · ${user.advocateProfile?.barCouncilNumber ?? ""}`}
        title={`Welcome back, ${user.fullName}`}
        description="Monitor active matters, upcoming hearings in IST, pending AI document reviews, and deadlines."
        actions={
          <>
            <Button asChild variant="primary" size="md">
              <Link href="/advocate/cases/new">
                <FolderPlus className="w-4 h-4" />
                <span>Create Case</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="md">
              <Link href="/advocate/documents">
                <FileText className="w-4 h-4" />
                <span>Upload Document</span>
              </Link>
            </Button>
          </>
        }
      />

      {/* Quick Actions Strip */}
      <div className="flex flex-wrap gap-2.5">
        <Button asChild variant="secondary" size="sm">
          <Link href="/advocate/cases/new">
            <Plus className="w-3.5 h-3.5 text-coral-ink" />
            <span>Create Case</span>
          </Link>
        </Button>
        <Button asChild variant="secondary" size="sm">
          <Link href="/advocate/clients">
            <UserPlus className="w-3.5 h-3.5 text-coral-ink" />
            <span>Add Client</span>
          </Link>
        </Button>
        <Button asChild variant="secondary" size="sm">
          <Link href="/advocate/documents">
            <FileText className="w-3.5 h-3.5 text-coral-ink" />
            <span>Upload Document</span>
          </Link>
        </Button>
        <Button asChild variant="secondary" size="sm">
          <Link href="/advocate/hearings">
            <CalendarClock className="w-3.5 h-3.5 text-coral-ink" />
            <span>Schedule Hearing</span>
          </Link>
        </Button>
        <Button asChild variant="secondary" size="sm">
          <Link href="/advocate/analysis">
            <Sparkles className="w-3.5 h-3.5 text-coral-ink" />
            <span>Analyze Document</span>
          </Link>
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Cases" value={totalCases} icon={Briefcase} />
        <StatCard label="Active Cases" value={activeCases} icon={CheckCircle2} accent />
        <StatCard label="Total Clients" value={totalClients} icon={Users} />
        <StatCard label="Documents" value={totalDocuments} icon={FileText} />
        <StatCard label="Pending Cases" value={pendingCases} icon={Clock} />
        <StatCard
          label="Upcoming Hearings"
          value={upcomingHearings.length}
          icon={CalendarClock}
        />
        <StatCard
          label="Pending AI Reviews"
          value={pendingDocReviews}
          icon={FileSearch}
          accent={pendingDocReviews > 0}
        />
        <StatCard
          label="Overdue Deadlines"
          value={overdueReminders}
          icon={AlertCircle}
          accent={overdueReminders > 0}
        />
      </div>

      {/* Charts */}
      <AdvocateDashboardCharts
        statusDistribution={statusDistribution}
        monthlyActivity={Array.from(monthBuckets.values())}
      />

      {/* Operational Grids */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Cases Table */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Cases</CardTitle>
            <Link
              href="/advocate/cases"
              className="text-xs font-bold text-coral-ink hover:underline"
            >
              View all cases
            </Link>
          </CardHeader>
          <CardContent>
            {cases.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No cases created yet"
                description="Create your first legal matter to manage clients, documents, hearings, and timelines."
                action={
                  <Button asChild variant="primary" size="sm">
                    <Link href="/advocate/cases/new">Create Case</Link>
                  </Button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-line text-xs uppercase tracking-wider text-ink-muted">
                      <th className="py-2.5 pr-3">Case</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 pl-3">Priority</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {cases.slice(0, 6).map((c) => (
                      <tr key={c.id} className="hover:bg-paper/60 transition-colors">
                        <td className="py-3 pr-3">
                          <Link
                            href={`/advocate/cases/${c.id}`}
                            className="font-semibold text-ink hover:text-coral-ink block"
                          >
                            {c.title}
                          </Link>
                          <span className="text-xs font-mono text-ink-muted">
                            {c.caseCode} · {c.courtName}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-xs text-ink-soft">
                          {CASE_TYPE_LABELS[c.caseType]}
                        </td>
                        <td className="py-3 px-3">
                          <CaseStatusBadge status={c.status} />
                        </td>
                        <td className="py-3 pl-3">
                          <CasePriorityBadge priority={c.priority} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Hearing Schedule */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Upcoming Hearing Schedule</CardTitle>
            <Link
              href="/advocate/hearings"
              className="text-xs font-bold text-coral-ink hover:underline"
            >
              Calendar
            </Link>
          </CardHeader>
          <CardContent>
            {upcomingHearings.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="No upcoming hearings"
                description="Schedule hearings to receive automated IST reminders."
              />
            ) : (
              <div className="space-y-3">
                {upcomingHearings.map((h) => (
                  <Link
                    key={h.id}
                    href={`/advocate/cases/${h.case.id}`}
                    className="block p-3 rounded-[10px] border border-line bg-paper/60 hover:border-coral/40 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-coral-ink">
                        {formatDateIST(h.hearingDate)}
                        {h.hearingTime ? ` · ${h.hearingTime}` : ""}
                      </span>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {h.case.caseCode}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-ink mt-1">
                      {h.purpose}
                    </p>
                    <p className="text-xs text-ink-soft truncate">
                      {h.courtName}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Documents */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Documents</CardTitle>
            <Link
              href="/advocate/documents"
              className="text-xs font-bold text-coral-ink hover:underline"
            >
              All documents
            </Link>
          </CardHeader>
          <CardContent>
            {recentDocuments.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No documents uploaded"
                description="Upload PDF, PNG, or JPEG legal filings into private storage."
              />
            ) : (
              <div className="space-y-2.5">
                {recentDocuments.map((d) => (
                  <Link
                    key={d.id}
                    href={`/advocate/analysis/${d.id}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-[10px] border border-line bg-paper/50 hover:border-coral/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">
                        {d.originalFileName}
                      </p>
                      <p className="text-xs font-mono text-ink-muted">
                        {d.documentCode} · {d.case.caseCode}
                      </p>
                    </div>
                    <ProcessingStatusBadge status={d.processingStatus} />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pending Reminders */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Pending Reminders</CardTitle>
            <Link
              href="/advocate/reminders"
              className="text-xs font-bold text-coral-ink hover:underline"
            >
              Manage reminders
            </Link>
          </CardHeader>
          <CardContent>
            {pendingReminders.length === 0 ? (
              <EmptyState
                icon={Clock}
                title="No pending reminders"
                description="Create hearing or deadline reminders to stay ahead of filing dates."
              />
            ) : (
              <div className="space-y-2.5">
                {pendingReminders.map((r) => {
                  const isOverdue = r.dueDate < now;
                  return (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-[10px] border border-line bg-paper/50"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">
                          {r.title}
                        </p>
                        <p className="text-xs text-ink-muted truncate">
                          {r.case ? `${r.case.caseCode} · ` : ""}
                          Due {formatDateIST(r.dueDate)} ({r.offsetDays}d alert)
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-xs font-mono font-bold ${
                          isOverdue ? "text-coral-ink" : "text-ink"
                        }`}
                      >
                        {isOverdue ? "Overdue" : "Upcoming"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="lg:col-span-12">
          <CardHeader>
            <CardTitle className="text-base inline-flex items-center gap-2">
              <Activity className="w-4 h-4 text-coral-ink" />
              <span>Recent Practice Activity</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No activity recorded yet"
                description="Case creations, document uploads, client assignments, and hearing updates appear here."
              />
            ) : (
              <div className="divide-y divide-line text-xs">
                {recentActivity.map((log) => (
                  <div
                    key={log.id}
                    className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-coral-ink">
                        {log.action}
                      </span>
                      <span className="text-ink-muted">
                        ({log.resourceType})
                      </span>
                    </div>
                    <span className="font-mono text-ink-muted">
                      {formatDateTimeIST(log.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
