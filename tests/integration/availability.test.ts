import { expect, it } from "vitest";
import { db } from "@/lib/db";
import {
  minimumAvailable,
  listCatalog,
  getCatalogMonth,
  getAvailability,
} from "@/server/services/availability-service";
import { monthWindow, parseWibMinute } from "@/lib/catalog-dates";

const at = (hour: number) => new Date(Date.UTC(2032, 0, 1, hour));
const reservation = (start: number, end: number, quantity: number) => ({
  quantity,
  loan: { pickupAt: at(start), dueAt: at(end), status: "APPROVED" as const },
});
it("subtracts peak concurrent demand and damaged stock; adjacent reservations share a boundary", () => {
  const item = {
    status: "ACTIVE" as const,
    totalStock: 10,
    unavailableStock: 2,
    loanItems: [
      reservation(0, 2, 3),
      reservation(2, 6, 4),
      reservation(3, 7, 2),
      reservation(7, 8, 8),
    ],
  };
  expect(minimumAvailable(item, at(1), at(7), at(0))).toBe(2);
  expect(minimumAvailable(item, at(0), at(2), at(0))).toBe(5);
  expect(
    minimumAvailable({ ...item, status: "INACTIVE" }, at(0), at(2), at(0)),
  ).toBe(0);
});
it("uses Jakarta midnight even across UTC dates and leap months", () => {
  expect(monthWindow("2032-02").from.toISOString()).toBe(
    "2032-01-31T17:00:00.000Z",
  );
  expect(monthWindow("2032-02").to.toISOString()).toBe(
    "2032-02-29T17:00:00.000Z",
  );
  expect(parseWibMinute("2032-02-01T01:15")?.toISOString()).toBe(
    "2032-01-31T18:15:00.000Z",
  );
  expect(parseWibMinute("2031-02-29T00:00")).toBeNull();
});
it("reads outstanding and returned quantities inside the caller transaction", async () => {
  const rollback = new Error("rollback fixture");
  await expect(
    db.$transaction(async (tx) => {
      const category = await tx.category.findFirstOrThrow();
      const borrower = await tx.user.findFirstOrThrow();
      const item = await tx.item.create({
        data: {
          name: "Availability fixture",
          totalStock: 6,
          categoryId: category.id,
        },
      });
      const loan = await tx.loan.create({
        data: {
          code: crypto.randomUUID(),
          borrowerId: borrower.id,
          purpose: "Test",
          pickupAt: new Date(0),
          dueAt: new Date(1000),
          status: "CHECKED_OUT",
          items: { create: { itemId: item.id, quantity: 2 } },
        },
      });
      for (const [status, expected] of [
        ["CHECKED_OUT", 4],
        ["OVERDUE", 4],
        ["RETURNED", 6],
        ["CANCELLED", 6],
      ] as const) {
        await tx.loan.update({ where: { id: loan.id }, data: { status } });
        expect(await getAvailability(item.id, at(0), at(1), tx)).toBe(expected);
      }
      throw rollback;
    }),
  ).rejects.toBe(rollback);
});

it("shows the same minimum in filtered results and the corresponding WIB calendar day", async () => {
  const category = await db.category.findFirstOrThrow();
  const borrower = await db.user.findFirstOrThrow();
  const name = `Catalog ${crypto.randomUUID()}`;
  const item = await db.item.create({
    data: { name, categoryId: category.id, totalStock: 3, unavailableStock: 1 },
  });
  try {
    const feb1 = parseWibMinute("2032-02-01T00:00")!;
    const feb2 = parseWibMinute("2032-02-02T00:00")!;
    await db.loan.create({
      data: {
        borrowerId: borrower.id,
        purpose: "Calendar test",
        code: name,
        status: "PENDING",
        pickupAt: new Date(+feb1 - 60000),
        dueAt: new Date(+feb1 + 60000),
        items: { create: { itemId: item.id, quantity: 2 } },
      },
    });
    expect(
      await listCatalog(feb1, feb2, name, category.id, "available"),
    ).toHaveLength(0);
    expect(
      await listCatalog(feb1, feb2, name, category.id, "unavailable"),
    ).toMatchObject([{ id: item.id, available: 0 }]);
    const calendar = await getCatalogMonth(item.id, "2032-02");
    expect(calendar?.days.slice(0, 2)).toEqual([
      { date: feb1, available: 0 },
      { date: feb2, available: 2 },
    ]);
    await db.item.update({
      where: { id: item.id },
      data: { status: "INACTIVE" },
    });
    expect(await getCatalogMonth(item.id, "2032-02")).toBeNull();
  } finally {
    await db.loan.deleteMany({ where: { code: name } });
    await db.item.delete({ where: { id: item.id } });
  }
});

it("builds the final four-digit calendar month without wrapping its end date", () => {
  expect(monthWindow("9999-12").days).toHaveLength(31);
});
