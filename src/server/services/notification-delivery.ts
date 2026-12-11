import { db } from "@/lib/db";
import { renderNotificationEmail } from "@/lib/mail/notification-email";
import { getMailProvider } from "@/lib/mail/provider";

export async function deliverNotification(
  notificationId: string,
): Promise<void> {
  try {
    const provider = getMailProvider();
    if (!provider) return;
    await db.$transaction(
      async (tx) => {
        // The conditional write locks this notification; rollback releases the claim on failure.
        const claimed = await tx.notification.updateMany({
          where: { id: notificationId, sentAt: null },
          data: { sentAt: new Date() },
        });
        if (!claimed.count) return;
        const { user, message } = await tx.notification.findUniqueOrThrow({
          where: { id: notificationId },
          select: {
            message: true,
            user: { select: { email: true, name: true } },
          },
        });
        const mail = await renderNotificationEmail(user.name, message);
        await provider.send(notificationId, { to: user.email, ...mail });
      },
      { timeout: 15000 },
    );
  } catch {
    // Do not expose recipient details, or turn a committed loan into a reported failure.
    console.warn("Notification delivery pending retry", { notificationId });
  }
}
