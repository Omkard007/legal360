import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { PageHeader } from "@/components/shared/page-header";
import { CaseForm } from "@/components/cases/case-form";

export const dynamic = "force-dynamic";

export default async function NewCasePage() {
  await requirePortalPageUser("ADVOCATE");

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        eyebrow="New Matter"
        title="Create Legal Case"
        description="Register a new matter with court metadata, priority, and encrypted private notes."
      />
      <CaseForm mode="create" />
    </div>
  );
}
