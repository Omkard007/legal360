import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { isClerkPublishableKeyConfigured } from "@/lib/utils/env";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export const dynamic = "force-dynamic";

export default async function AdvocatePortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePortalPageUser("ADVOCATE");

  return (
    <DashboardShell
      role="ADVOCATE"
      userName={user.fullName}
      userEmail={user.email}
      clerkUserId={user.clerkId}
      clerkEnabled={isClerkPublishableKeyConfigured()}
    >
      {children}
    </DashboardShell>
  );
}
