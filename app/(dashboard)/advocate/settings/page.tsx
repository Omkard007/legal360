import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { PageHeader } from "@/components/shared/page-header";
import { ProfileSettingsForm } from "@/components/shared/profile-settings-form";

export const dynamic = "force-dynamic";

export default async function AdvocateSettingsPage() {
  const user = await requirePortalPageUser("ADVOCATE");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Preferences"
        title="Advocate Settings"
        description="Manage your profile details, practice area, and office address."
      />
      <ProfileSettingsForm user={user} />
    </div>
  );
}
