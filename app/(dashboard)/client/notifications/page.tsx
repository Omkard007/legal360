import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { listUserNotifications } from "@/services/notifications/notification.service";
import { PageHeader } from "@/components/shared/page-header";
import { NotificationsList } from "@/components/notifications/notifications-list";

export const dynamic = "force-dynamic";

export default async function ClientNotificationsPage() {
  const user = await requirePortalPageUser("CLIENT");
  const { items, unreadCount } = await listUserNotifications(user.id, {
    limit: 50,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Updates"
        title="Notifications"
        description="Case assignments, shared documents, and hearing updates."
      />
      <NotificationsList items={items} unreadCount={unreadCount} />
    </div>
  );
}
