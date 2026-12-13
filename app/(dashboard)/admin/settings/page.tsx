import { prisma } from "@/lib/db/prisma";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { PageHeader } from "@/components/shared/page-header";
import { AdminSettingsManager } from "@/components/admin/admin-settings-manager";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requirePortalPageUser("ADMIN");

  const settings = await prisma.platformSetting.findMany({
    orderBy: { key: "asc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Configuration"
        title="Platform Settings"
        description="Manage platform-wide upload and retention policies."
      />
      <AdminSettingsManager initialSettings={settings} />
    </div>
  );
}
