import Link from "next/link";
import { Briefcase, CalendarClock, FileText, Bell } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { listClientCases } from "@/services/cases/case.service";
import { listClientHearings } from "@/services/tracking/hearing.service";
import { listUserNotifications } from "@/services/notifications/notification.service";
import { formatDateIST } from "@/lib/utils/date";
import { PageHeader, StatCard, EmptyState } from "@/components/shared/page-header";
import { CaseStatusBadge, HearingStatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function ClientDashboardPage() {
  const user = await requirePortalPageUser("CLIENT");
  const now = new Date();

  const [assignments, hearings, sharedDocs, notificationsData] =
    await Promise.all([
      listClientCases(user.id),
      listClientHearings(user.id),
      prisma.documentShare.findMany({
        where: {
          clientUserId: user.id,
          revokedAt: null,
          document: { deletedAt: null },
        },
        include: {
          document: {
            select: {
              id: true,
              documentCode: true,
              originalFileName: true,
              category: true,
              createdAt: true,
              case: { select: { id: true, caseCode: true, title: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      listUserNotifications(user.id, { limit: 5 }),
    ]);

  const upcomingHearings = hearings.filter(
    (h) => h.status === "SCHEDULED" && new Date(h.hearingDate) >= now
  );
  const activeCasesCount = assignments.filter(
    (a) => a.case.status === "ACTIVE"
  ).length;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Client Portal"
        title={`Welcome, ${user.fullName}`}
        description="View your assigned legal cases, upcoming court hearings, shared documents, and verified updates."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Assigned Cases"
          value={assignments.length}
          icon={Briefcase}
        />
        <StatCard
          label="Active Matters"
          value={activeCasesCount}
          icon={Briefcase}
          accent
        />
        <StatCard
          label="Upcoming Hearings"
          value={upcomingHearings.length}
          icon={CalendarClock}
        />
        <StatCard
          label="Shared Documents"
          value={sharedDocs.length}
          icon={FileText}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Assigned Cases</CardTitle>
            <Link
              href="/client/cases"
              className="text-xs font-bold text-coral-ink hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {assignments.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No cases assigned yet"
                description="Your advocate must explicitly assign you to a case before case records become visible."
              />
            ) : (
              <div className="divide-y divide-line">
                {assignments.map(({ case: c }) => (
                  <div
                    key={c.id}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/client/cases/${c.id}`}
                        className="font-bold text-sm text-ink hover:text-coral-ink truncate block"
                      >
                        {c.title}
                      </Link>
                      <p className="text-xs font-mono text-ink-muted">
                        {c.caseCode} · {c.courtName} · Adv. {c.advocate.fullName}
                      </p>
                    </div>
                    <CaseStatusBadge status={c.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Upcoming Hearings</CardTitle>
            <Link
              href="/client/hearings"
              className="text-xs font-bold text-coral-ink hover:underline"
            >
              All hearings
            </Link>
          </CardHeader>
          <CardContent>
            {upcomingHearings.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="No upcoming hearings"
                description="Scheduled court dates for your cases will appear here."
              />
            ) : (
              <div className="space-y-3">
                {upcomingHearings.slice(0, 4).map((h) => (
                  <div
                    key={h.id}
                    className="p-3 rounded-[10px] border border-line bg-paper/60 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-coral-ink">
                        {formatDateIST(h.hearingDate)}
                        {h.hearingTime ? ` · ${h.hearingTime} IST` : ""}
                      </span>
                      <HearingStatusBadge status={h.status} />
                    </div>
                    <p className="text-sm font-semibold text-ink">{h.purpose}</p>
                    <p className="text-xs text-ink-muted">
                      {h.case.caseCode} · {h.courtName}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recently Shared Documents</CardTitle>
            <Link
              href="/client/documents"
              className="text-xs font-bold text-coral-ink hover:underline"
            >
              All documents
            </Link>
          </CardHeader>
          <CardContent>
            {sharedDocs.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No shared documents"
                description="Documents shared by your advocate will appear here."
              />
            ) : (
              <div className="divide-y divide-line">
                {sharedDocs.map((s) => (
                  <div
                    key={s.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-ink truncate">
                        {s.document.originalFileName}
                      </p>
                      <p className="text-xs font-mono text-ink-muted">
                        {s.document.documentCode} · {s.document.case.caseCode}
                      </p>
                    </div>
                    <Link
                      href="/client/documents"
                      className="text-xs font-bold text-coral-ink hover:underline shrink-0"
                    >
                      Open
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Updates</CardTitle>
            <Link
              href="/client/notifications"
              className="text-xs font-bold text-coral-ink hover:underline"
            >
              Notifications
            </Link>
          </CardHeader>
          <CardContent>
            {notificationsData.items.length === 0 ? (
              <EmptyState
                icon={Bell}
                title="No recent notifications"
                description="Case updates and shared document notices will appear here."
              />
            ) : (
              <div className="divide-y divide-line">
                {notificationsData.items.map((n) => (
                  <div key={n.id} className="py-2.5 space-y-0.5">
                    <p className="font-semibold text-sm text-ink">{n.title}</p>
                    <p className="text-xs text-ink-soft">{n.message}</p>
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
