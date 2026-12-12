import Link from "next/link";
import { FolderPlus } from "lucide-react";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { PageHeader } from "@/components/shared/page-header";
import { CaseTable } from "@/components/cases/case-table";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AdvocateCasesPage() {
  await requirePortalPageUser("ADVOCATE");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Case Management"
        title="Legal Case Register"
        description="Search, filter, sort, and manage all active, pending, and archived matters in your practice."
        actions={
          <Button asChild variant="primary">
            <Link href="/advocate/cases/new">
              <FolderPlus className="w-4 h-4" />
              <span>Create Case</span>
            </Link>
          </Button>
        }
      />
      <CaseTable />
    </div>
  );
}
