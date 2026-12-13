import { notFound } from "next/navigation";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { getAdminUserDetail } from "@/services/admin/admin.service";
import { PageHeader } from "@/components/shared/page-header";
import {
  AccountStatusBadge,
  ApprovalStatusBadge,
} from "@/components/shared/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTimeIST } from "@/lib/utils/date";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  await requirePortalPageUser("ADMIN");
  const { userId } = await params;

  let detail;
  try {
    detail = await getAdminUserDetail(userId);
  } catch {
    notFound();
  }

  const { user, auditLogs } = detail;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account Inspection"
        title={user.fullName}
        description={user.email}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="default">{user.role}</Badge>
            <AccountStatusBadge status={user.accountStatus} />
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Account Metadata</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-xs font-mono text-ink-muted">REGISTERED</p>
              <p className="text-ink">{formatDateTimeIST(user.createdAt)}</p>
            </div>
            <div>
              <p className="text-xs font-mono text-ink-muted">ONBOARDING</p>
              <p className="text-ink">
                {user.onboardingCompleted ? "Completed" : "Incomplete"}
              </p>
            </div>
            {user.advocateProfile && (
              <div className="pt-2 border-t border-line space-y-2">
                <p className="text-xs font-mono text-ink-muted">
                  BAR COUNCIL ID
                </p>
                <p className="font-mono font-semibold text-ink">
                  {user.advocateProfile.barCouncilNumber}
                </p>
                <ApprovalStatusBadge
                  status={user.advocateProfile.approvalStatus}
                />
              </div>
            )}
            <div className="pt-2 border-t border-line text-xs text-ink-muted">
              Confidential case documents, private notes, and AI analyses are
              strictly isolated from administrator inspection.
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">Account Audit Records</CardTitle>
          </CardHeader>
          <CardContent>
            {auditLogs.length === 0 ? (
              <p className="text-sm text-ink-soft">
                No audit records found for this account.
              </p>
            ) : (
              <div className="divide-y divide-line text-xs">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="py-2.5 flex items-center justify-between gap-4"
                  >
                    <div>
                      <span className="font-mono font-bold text-coral-ink">
                        {log.action}
                      </span>
                      <span className="ml-2 text-ink-muted">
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
