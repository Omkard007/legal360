import Link from "next/link";
import {
  Activity,
  Ban,
  CheckCircle2,
  Clock,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { getAdminDashboardOverview } from "@/services/admin/admin.service";
import { formatDateTimeIST } from "@/lib/utils/date";
import { PageHeader, StatCard, EmptyState } from "@/components/shared/page-header";
import { AdminDashboardCharts } from "@/components/dashboard/admin-charts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await requirePortalPageUser("ADMIN");
  const overview = await getAdminDashboardOverview();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Platform Governance"
        title="Administrator Console"
        description="Review advocate Bar Council verifications, manage user account status, and monitor non-confidential audit activity."
        actions={
          <Button asChild variant="primary">
            <Link href="/admin/approvals">
              <UserCheck className="w-4 h-4" />
              <span>
                Pending Approvals ({overview.stats.pendingApprovals})
              </span>
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          label="Total Users"
          value={overview.stats.totalUsers}
          icon={Users}
        />
        <StatCard
          label="Advocates"
          value={overview.stats.totalAdvocates}
          icon={ShieldCheck}
        />
        <StatCard
          label="Clients"
          value={overview.stats.totalClients}
          icon={Users}
        />
        <StatCard
          label="Pending Approvals"
          value={overview.stats.pendingApprovals}
          icon={Clock}
          accent={overview.stats.pendingApprovals > 0}
        />
        <StatCard
          label="Active Accounts"
          value={overview.stats.activeAccounts}
          icon={CheckCircle2}
        />
        <StatCard
          label="Suspended"
          value={overview.stats.suspendedAccounts}
          icon={Ban}
          accent={overview.stats.suspendedAccounts > 0}
        />
      </div>

      <AdminDashboardCharts
        registrationTrends={overview.registrationTrends}
        roleDistribution={overview.roleDistribution}
      />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">
            Recent Non-Confidential Platform Activity
          </CardTitle>
          <Link
            href="/admin/activity"
            className="text-xs font-bold text-coral-ink hover:underline"
          >
            Full audit log
          </Link>
        </CardHeader>
        <CardContent>
          {overview.recentActivity.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No audit activity recorded"
              description="Sensitive administrative and security events will appear here."
            />
          ) : (
            <div className="divide-y divide-line text-xs">
              {overview.recentActivity.map((log) => (
                <div
                  key={log.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-coral-ink">
                      {log.action}
                    </span>
                    <span className="text-ink-muted">
                      ({log.resourceType})
                    </span>
                    <span className="text-ink">
                      by {log.actor?.fullName ?? "System"}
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
  );
}
