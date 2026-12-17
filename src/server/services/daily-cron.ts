import type { Prisma } from "@/generated/prisma/client";
import { wibMinute } from "@/lib/catalog-dates";
import { formatJakartaDateTime } from "@/lib/date";
import { invalidateDashboardCache } from "@/lib/cache";
import { pruneExpiredRefreshTokens } from "@/lib/auth/tokens";
import { db } from "@/lib/db";
import { bumpSyncVersion } from "@/lib/realtime-sync";
import { recordAuditLog } from "./audit-service";
import { deliverNotification } from "./notification-delivery";

const batchSize = 25;
const day = 86_400_000;
type Rule = {
  where: Prisma.LoanWhereInput;
  event: string;
  type: string;
  status?: "CANCELLED" | "OVERDUE";
  message: (loan: { code: string; pickupAt: Date; dueAt: Date }) => string;
};
const cancelReason = "Barang tidak diambil dalam batas waktu pengambilan.";

function dailyRules(now: Date): Rule[] {
  const start = new Date(`${wibMinute(now).slice(0, 10)}T00:00:00+07:00`);
  const tomorrow = new Date(+start + day);
  const nextDay = new Date(+tomorrow + day);
  const hours = Number(process.env.NO_SHOW_HOURS ?? 24);
  if (!Number.isFinite(hours) || hours <= 0)
    throw new Error("Invalid NO_SHOW_HOURS");
  return [
    {
      where: { status: "CHECKED_OUT", dueAt: { lt: now } },
      event: "overdue",
      type: "LOAN_OVERDUE",
      status: "OVERDUE",
      message: (l) =>
        `Peminjaman ${l.code} telah melewati batas pengembalian ${formatJakartaDateTime(l.dueAt)} WIB.`,
    },
    {
      where: {
        status: "APPROVED",
        pickupAt: { lt: new Date(+now - hours * 3600000) },
      },
      event: "no-show",
      type: "LOAN_CANCELLED",
      status: "CANCELLED",
      message: (l) => `Peminjaman ${l.code} dibatalkan. ${cancelReason}`,
    },
    {
      where: { status: "APPROVED", pickupAt: { gte: tomorrow, lt: nextDay } },
      event: "pickup-h1",
      type: "PICKUP_REMINDER",
      message: (l) =>
        `Jadwal pengambilan ${l.code}: ${formatJakartaDateTime(l.pickupAt)} WIB.`,
    },
    ...[
      { event: "return-h1", gte: tomorrow, lt: nextDay },
      { event: "return-h0", gte: now, lt: tomorrow },
    ].map(({ event, gte, lt }): Rule => ({
      where: { status: "CHECKED_OUT", dueAt: { gte, lt } },
      event,
      type: "RETURN_REMINDER",
      message: (l) =>
        `Jadwal pengembalian ${l.code}: ${formatJakartaDateTime(l.dueAt)} WIB.`,
    })),
  ];
}

async function processBatch(rule: Rule) {
  return db.$transaction(async (tx) => {
    const where = {
      ...rule.where,
      notifications: { none: { scheduledEvent: rule.event } },
    };
    const selection = {
      id: true,
      borrowerId: true,
      code: true,
      pickupAt: true,
      dueAt: true,
    } as const;
    const candidates = await tx.loan.findMany({
      where,
      select: selection,
      orderBy: { id: "asc" },
      take: batchSize,
    });
    if (!candidates.length) return 0;
    let loans = candidates;
    if (rule.status) {
      loans = await tx.loan.updateManyAndReturn({
        where: { ...rule.where, id: { in: candidates.map((l) => l.id) } },
        data: {
          status: rule.status,
          cancelReason: rule.status === "CANCELLED" ? cancelReason : undefined,
        },
        select: selection,
      });
      for (const loan of loans)
        await recordAuditLog(tx, {
          entity: "Loan",
          entityId: loan.id,
          action: rule.type,
          meta: { status: rule.status, source: "cron" },
        });
    }
    await tx.notification.createMany({
      data: loans.map((loan) => ({
        loanId: loan.id,
        userId: loan.borrowerId,
        scheduledEvent: rule.event,
        type: rule.type,
        message: rule.message(loan),
      })),
      skipDuplicates: true,
    });
    return candidates.length;
  });
}

export async function runDailyCron() {
  const now = new Date();
  const started = performance.now();
  const rules = dailyRules(now);
  let moreLoans = true;
  while (moreLoans && performance.now() - started < 25_000) {
    moreLoans = false;
    for (const rule of rules) {
      if ((await processBatch(rule)) === batchSize) moreLoans = true;
    }
  }
  let mailAttempts = 0;
  if (process.env.VERCEL_ENV !== "preview") {
    const ready = {
      sentAt: null,
      OR: [{ retryAfter: null }, { retryAfter: { lte: now } }],
    };
    while (performance.now() - started < 40_000) {
      const pending = await db.notification.findMany({
        where: ready,
        select: { id: true },
        orderBy: { createdAt: "asc" },
        take: 4,
      });
      if (!pending.length) break;
      const attempted = await Promise.all(
        pending.map(async ({ id }) => {
          // A crashed worker or failed delivery becomes eligible on a later run.
          const claim = await db.notification.updateMany({
            where: { id, ...ready },
            data: { retryAfter: new Date(+now + 3600000) },
          });
          if (claim.count) await deliverNotification(id);
          return claim.count;
        }),
      );
      mailAttempts += attempted.reduce((a, b) => a + b, 0);
    }
  }
  await Promise.all([
    invalidateDashboardCache(now),
    bumpSyncVersion("loans", "admin"),
    pruneExpiredRefreshTokens(now),
  ]);
  return { moreLoans, mailAttempts };
}
