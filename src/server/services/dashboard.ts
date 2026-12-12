import type { LoanStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { wibMinute } from "@/lib/catalog-dates";

export function effectiveStatus(
  loan: { status: LoanStatus; dueAt: Date },
  now: Date,
) {
  return loan.status === "CHECKED_OUT" && loan.dueAt < now
    ? "OVERDUE"
    : loan.status;
}

export function dashboardGroups<
  T extends { status: LoanStatus; pickupAt: Date; dueAt: Date },
>(loans: T[], now: Date) {
  const today = wibMinute(now).slice(0, 10);
  const onDate = (date: Date) => wibMinute(date).startsWith(today);
  return {
    pickups: loans.filter((l) => l.status === "APPROVED" && onDate(l.pickupAt)),
    returns: loans.filter(
      (l) => ["CHECKED_OUT", "OVERDUE"].includes(l.status) && onDate(l.dueAt),
    ),
    overdue: loans.filter((l) => effectiveStatus(l, now) === "OVERDUE"),
    pending: loans.filter((l) => l.status === "PENDING"),
  };
}

export async function getDashboard(now = new Date()) {
  const start = new Date(`${wibMinute(now).slice(0,10)}T00:00:00+07:00`);
  const tomorrow = new Date(+start + 86_400_000);
  const loans = await db.loan.findMany({
    where: {
      OR: [
        { status: { in: ["PENDING", "OVERDUE"] } },
        { status: "APPROVED", pickupAt: { gte: start, lt: tomorrow } },
        { status: "CHECKED_OUT", dueAt: { lt: tomorrow } },
      ],
    },
    select: {
      id: true,
      code: true,
      pickupAt: true,
      dueAt: true,
      status: true,
      borrower: { select: { name: true } },
    },
    orderBy: [{ dueAt: "asc" }, { code: "asc" }],
  });
  return dashboardGroups(loans, now);
}
