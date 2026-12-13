import { Activity } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTimeIST } from "@/lib/utils/date";

export const dynamic = "force-dynamic";

export default async function AdminActivityPage() {
  await requirePortalPageUser("ADMIN");

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 80,
    include: {
      actor: {
        select: { fullName: true, email: true, role: true },
      },
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Audit Trail"
        title="Platform Activity"
        description="Non-confidential security, approval, and operational audit records."
      />

      {logs.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No activity logged yet"
          description="Account approvals, case actions, and security events will appear here."
        />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-paper/80 border-b border-line uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Resource</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Timestamp (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-paper/50">
                    <td className="py-3 px-4 font-mono font-bold text-coral-ink">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 text-ink">
                      {log.resourceType}
                      {log.resourceId ? ` · ${log.resourceId.slice(0, 10)}...` : ""}
                    </td>
                    <td className="py-3 px-4 text-ink-soft">
                      {log.actor
                        ? `${log.actor.fullName} (${log.actor.role})`
                        : "System"}
                    </td>
                    <td className="py-3 px-4 font-mono text-ink-muted">
                      {formatDateTimeIST(log.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
