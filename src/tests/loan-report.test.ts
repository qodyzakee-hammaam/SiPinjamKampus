import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it } from "vitest";
import { db } from "@/lib/db";
import { exportLoanCsv, getItemHistory } from "@/server/services/loan-report";

const prefix = randomUUID();
const itemId = `${prefix}-item`;
const name = '=Barang "uji", A';
const dates = [
  "2040-02-28T16:59:59.999Z",
  "2040-02-28T17:00:00Z",
  "2040-02-29T16:59:59.999Z",
  "2040-02-29T17:00:00Z",
];

beforeAll(async () => {
  const category = await db.category.findFirstOrThrow();
  const borrower = await db.user.findFirstOrThrow();
  await db.item.create({
    data: {
      id: itemId,
      name,
      totalStock: 4,
      categoryId: category.id,
      status: "INACTIVE",
    },
  });
  for (const [i, pickup] of dates.entries()) {
    await db.loan.create({
      data: {
        code: `${prefix}-${i}`,
        borrowerId: borrower.id,
        purpose: "Laporan",
        pickupAt: new Date(pickup),
        dueAt: new Date(+new Date(pickup) + 3600000),
        items: { create: { itemId, quantity: 2 } },
      },
    });
  }
});

afterAll(async () => {
  await db.loan.deleteMany({ where: { code: { startsWith: prefix } } });
  await db.item.deleteMany({ where: { id: itemId } });
  await db.$disconnect();
});

it("exports pickups within inclusive Jakarta dates with spreadsheet-safe item names", async () => {
  const csv = await exportLoanCsv("2040-02-29", "2040-02-29");
  expect(csv).toContain(`${prefix}-1`);
  expect(csv).toContain(`${prefix}-2`);
  expect(csv).not.toContain(`${prefix}-0`);
  expect(csv).not.toContain(`${prefix}-3`);
  expect(csv).toContain(`"'=Barang ""uji"", A"`);
});

it.each([
  ["2040-02-30", "2040-03-01"],
  ["2040-03-01", "2040-02-29"],
  ["", ""],
])("rejects invalid range %s %s", async (from, to) => {
  await expect(exportLoanCsv(from, to)).rejects.toMatchObject({ status: 400 });
});

it("returns only this item's loans, newest pickup first, even after deactivation", async () => {
  const item = await getItemHistory(itemId);
  expect(item?.loanItems.map((line) => line.loan.code)).toEqual(
    [3, 2, 1, 0].map((i) => `${prefix}-${i}`),
  );
  expect(await getItemHistory(`${prefix}-missing`)).toBeNull();
});
