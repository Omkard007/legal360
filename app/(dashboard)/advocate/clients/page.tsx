import { prisma } from "@/lib/db/prisma";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { listAdvocateClients } from "@/services/clients/client.service";
import { PageHeader } from "@/components/shared/page-header";
import { ClientsManager } from "@/components/clients/clients-manager";

export const dynamic = "force-dynamic";

export default async function AdvocateClientsPage() {
  const user = await requirePortalPageUser("ADVOCATE");
  const [{ contacts, invitations }, cases] = await Promise.all([
    listAdvocateClients(user.id),
    prisma.case.findMany({
      where: { advocateId: user.id },
      select: { id: true, caseCode: true, title: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Client Management"
        title="Clients & Invitations"
        description="Manage client contact records, issue single-use expiring invitation tokens, and review assigned matters."
      />
      <ClientsManager
        contacts={contacts}
        invitations={invitations}
        cases={cases}
      />
    </div>
  );
}
