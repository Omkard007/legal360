import "server-only";
import type { NotificationType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

export async function createNotification(params: {
  recipientId: string;
  type: NotificationType;
  title: string;
  message: string;
  targetUrl?: string;
}) {
  return prisma.notification.create({
    data: {
      recipientId: params.recipientId,
      type: params.type,
      title: params.title,
      message: params.message,
      targetUrl: params.targetUrl ?? null,
    },
  });
}

export async function listUserNotifications(
  userId: string,
  options?: { unreadOnly?: boolean; limit?: number }
) {
  const limit = Math.min(Math.max(options?.limit ?? 30, 1), 100);
  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: {
        recipientId: userId,
        ...(options?.unreadOnly ? { isRead: false } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
    prisma.notification.count({
      where: {
        recipientId: userId,
        isRead: false,
      },
    }),
  ]);

  return { items, unreadCount };
}

export async function markNotificationRead(
  userId: string,
  notificationId: string
) {
  return prisma.notification.updateMany({
    where: {
      id: notificationId,
      recipientId: userId,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });
}

export async function markAllNotificationsRead(userId: string) {
  return prisma.notification.updateMany({
    where: {
      recipientId: userId,
      isRead: false,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });
}

/**
 * Idempotent due-date reminder processor.
 * Checks pending reminders whose trigger window (dueDate - offsetDays) has arrived
 * and creates in-app notifications while marking notifiedAt inside a transaction.
 */
export async function processDueReminders(userIdFilter?: string): Promise<number> {
  const now = new Date();
  const candidates = await prisma.reminder.findMany({
    where: {
      isCompleted: false,
      notifiedAt: null,
      ...(userIdFilter ? { userId: userIdFilter } : {}),
    },
    include: {
      case: {
        select: { id: true, caseCode: true, title: true },
      },
    },
    take: 200,
  });

  let createdCount = 0;

  for (const reminder of candidates) {
    const triggerAt = new Date(
      reminder.dueDate.getTime() - reminder.offsetDays * 24 * 60 * 60 * 1000
    );
    if (triggerAt > now) {
      continue;
    }

    await prisma.$transaction(async (tx) => {
      const updated = await tx.reminder.updateMany({
        where: {
          id: reminder.id,
          notifiedAt: null,
        },
        data: {
          notifiedAt: now,
        },
      });

      if (updated.count === 0) return;

      const casePrefix = reminder.case
        ? `[${reminder.case.caseCode}] `
        : "";
      const type: NotificationType =
        reminder.reminderType === "HEARING"
          ? "HEARING_REMINDER"
          : "DEADLINE_REMINDER";

      await tx.notification.create({
        data: {
          recipientId: reminder.userId,
          type,
          title: `${casePrefix}${reminder.title}`,
          message:
            reminder.description ||
            `Reminder due on ${reminder.dueDate.toLocaleDateString("en-IN", {
              timeZone: "Asia/Kolkata",
            })}.`,
          targetUrl: reminder.caseId
            ? `/advocate/cases/${reminder.caseId}`
            : "/advocate/reminders",
        },
      });
      createdCount += 1;
    });
  }

  return createdCount;
}
