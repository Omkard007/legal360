"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/page-header";
import { formatDateTimeIST } from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  targetUrl: string | null;
  isRead: boolean;
  createdAt: string | Date;
}

export function NotificationsList({
  items,
  unreadCount,
}: {
  items: NotificationRow[];
  unreadCount: number;
}) {
  const router = useRouter();
  const [updating, setUpdating] = useState(false);

  async function markRead(notificationId?: string) {
    setUpdating(true);
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          notificationId ? { notificationId } : { markAll: true }
        ),
      });
      if (!res.ok) throw new Error("Failed to update notifications.");
      router.refresh();
    } catch {
      toast.error("Could not update notification status.");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="space-y-4">
      {unreadCount > 0 && (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={updating}
            onClick={() => markRead()}
          >
            <CheckCheck className="w-4 h-4 text-coral-ink" />
            <span>Mark all as read ({unreadCount})</span>
          </Button>
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description="You will see hearing reminders, shared document alerts, and approval updates here."
        />
      ) : (
        <Card>
          <CardContent className="divide-y divide-line p-0">
            {items.map((n) => (
              <div
                key={n.id}
                className={cn(
                  "p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
                  !n.isRead && "bg-coral-tint/30"
                )}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-coral shrink-0" />
                    )}
                    <p className="font-bold text-sm text-ink">{n.title}</p>
                  </div>
                  <p className="text-sm text-ink-soft">{n.message}</p>
                  <p className="text-xs font-mono text-ink-muted">
                    {formatDateTimeIST(n.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {n.targetUrl && (
                    <Button asChild variant="outline" size="sm">
                      <Link href={n.targetUrl}>Open</Link>
                    </Button>
                  )}
                  {!n.isRead && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={updating}
                      onClick={() => markRead(n.id)}
                    >
                      Mark read
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
