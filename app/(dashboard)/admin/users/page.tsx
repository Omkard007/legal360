import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { listPlatformUsers } from "@/services/admin/admin.service";
import { PageHeader } from "@/components/shared/page-header";
import { AdminUsersTable } from "@/components/admin/admin-users-table";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  await requirePortalPageUser("ADMIN");
  const params = await searchParams;
  const users = await listPlatformUsers();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="User Directory"
        title="Platform Users"
        description="View registered accounts, inspect account-level audit logs, and suspend or reactivate access."
      />
      <AdminUsersTable users={users} initialSearch={params.search} />
    </div>
  );
}
