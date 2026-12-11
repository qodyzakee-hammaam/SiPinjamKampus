import type { Prisma } from "@/generated/prisma/client";
import type { ItemStatus, LoanStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { monthWindow } from "@/lib/catalog-dates";
import { ServiceError } from "./errors";

interface Inventory {
  status: ItemStatus;
  totalStock: number;
  unavailableStock: number;
  loanItems: {
    quantity: number;
    loan: { pickupAt: Date; dueAt: Date; status: LoanStatus };
  }[];
}

function reservations(from: Date, to: Date, now: Date) {
  if (!(from < to))
    throw new ServiceError(
      "INVALID_RANGE",
      "Waktu selesai harus setelah waktu mulai.",
    );
  return {
    where: {
      loan: {
        pickupAt: { lt: to },
        OR: [
          {
            status: { in: ["PENDING", "APPROVED", "CHECKED_OUT"] },
            dueAt: { gt: from },
          },
          { status: "OVERDUE" },
          { status: "CHECKED_OUT", dueAt: { lte: now } },
        ],
      },
    },
    select: {
      quantity: true,
      loan: { select: { pickupAt: true, dueAt: true, status: true } },
    },
  } satisfies Prisma.Item$loanItemsArgs;
}

// The query supplies active reservations. Combine deltas at equal timestamps for [from, to).
export function minimumAvailable(
  item: Inventory,
  from: Date,
  to: Date,
  now: Date,
) {
  if (item.status === "INACTIVE") return 0;
  const changes = new Map<number, number>();
  for (const { quantity, loan } of item.loanItems) {
    const outstanding =
      loan.status === "OVERDUE" ||
      (loan.status === "CHECKED_OUT" && loan.dueAt <= now);
    const start = Math.max(+from, +loan.pickupAt);
    const end = outstanding ? +to : Math.min(+to, +loan.dueAt);
    if (start >= end) continue;
    changes.set(start, (changes.get(start) ?? 0) + quantity);
    changes.set(end, (changes.get(end) ?? 0) - quantity);
  }
  let peak = 0;
  let occupied = 0;
  for (const [, delta] of [...changes].sort(([a], [b]) => a - b)) {
    occupied += delta;
    peak = Math.max(peak, occupied);
  }
  return Math.max(0, item.totalStock - item.unavailableStock - peak);
}

export async function getAvailability(
  itemId: string,
  from: Date,
  to: Date,
  client: Prisma.TransactionClient = db,
) {
  const now = new Date();
  const item = await client.item.findUnique({
    where: { id: itemId },
    include: { loanItems: reservations(from, to, now) },
  });
  if (!item)
    throw new ServiceError("NOT_FOUND", "Barang tidak ditemukan.", {
      status: 404,
    });
  return minimumAvailable(item, from, to, now);
}

export async function listCatalog(
  from: Date,
  to: Date,
  query: string,
  categoryId: string,
  availability: string,
) {
  const now = new Date();
  const items = await db.item.findMany({
    where: {
      status: "ACTIVE",
      categoryId: categoryId || undefined,
      name: { contains: query, mode: "insensitive" },
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    include: { category: true, loanItems: reservations(from, to, now) },
  });
  return items
    .map((item) => ({
      ...item,
      available: minimumAvailable(item, from, to, now),
    }))
    .filter((item) =>
      availability === "available"
        ? item.available > 0
        : availability === "unavailable"
          ? item.available === 0
          : true,
    );
}

export async function getCatalogMonth(id: string, month: string) {
  const window = monthWindow(month);
  const now = new Date();
  const item = await db.item.findFirst({
    where: { id, status: "ACTIVE" },
    include: {
      category: true,
      loanItems: reservations(window.from, window.to, now),
    },
  });
  if (!item) return null;
  return {
    item,
    ...window,
    days: window.days.map((date, index) => ({
      date,
      available: minimumAvailable(
        item,
        date,
        window.days[index + 1] ?? window.to,
        now,
      ),
    })),
  };
}
