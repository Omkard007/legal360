import { prisma } from "@/lib/db/prisma";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { PageHeader } from "@/components/shared/page-header";
import { AdvocateApprovalsTable } from "@/components/admin/advocate-approvals-table";

export const dynamic = "force-dynamic";

export default async function AdminApprovalsPage() {
  await requirePortalPageUser("ADMIN");

  const pending = await prisma.user.findMany({
    where: {
      role: "ADVOCATE",
      advocateProfile: { approvalStatus: "PENDING" },
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      createdAt: true,
      advocateProfile: true,
    },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Verification Queue"
        title="Pending Advocate Approvals"
        description="Verify Bar Council registration credentials before granting advocate workspace access."
      />
      <AdvocateApprovalsTable advocates={pending} />
    </div>
  );
}
