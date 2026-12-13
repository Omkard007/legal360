import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { PageHeader } from "@/components/shared/page-header";
import { ProfileSettingsForm } from "@/components/shared/profile-settings-form";

export const dynamic = "force-dynamic";

export default async function ClientSettingsPage() {
  const user = await requirePortalPageUser("CLIENT");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Profile"
        title="Client Settings"
        description="Manage your contact information and correspondence address."
      />
      <ProfileSettingsForm user={user} />
    </div>
  );
}
