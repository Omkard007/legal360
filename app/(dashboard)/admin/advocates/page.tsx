import { prisma } from "@/lib/db/prisma";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { PageHeader } from "@/components/shared/page-header";
import { AdvocateApprovalsTable } from "@/components/admin/advocate-approvals-table";

export const dynamic = "force-dynamic";

export default async function AdminAdvocatesPage() {
  await requirePortalPageUser("ADMIN");

  const advocates = await prisma.user.findMany({
    where: {
      role: "ADVOCATE",
      advocateProfile: { isNot: null },
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      createdAt: true,
      advocateProfile: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Directory"
        title="Registered Advocates"
        description="Review all pending, approved, and rejected advocate registrations."
      />
      <AdvocateApprovalsTable advocates={advocates} />
    </div>
  );
}
