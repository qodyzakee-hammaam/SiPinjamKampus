import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { wibMinute } from "@/lib/catalog-dates";
import {
  cancelLoan,
  getOwnLoan,
  listOwnLoans,
  submitLoan,
} from "@/server/services/booking-service";
import { deliverNotification } from "@/server/services/notification-delivery";

vi.mock("@/server/services/notification-delivery", () => ({
  deliverNotification: vi.fn(),
}));
const tag = crypto.randomUUID();
let borrower: string,
  officer: string,
  category: string,
  first: string,
  second: string;
const pickupAt = wibMinute(new Date(Date.now() + 86400000));
const dueAt = wibMinute(new Date(Date.now() + 90000000));
const input = () => ({
  purpose: tag,
  eventName: "Seminar",
  contactPhone: "08123456789",
  pickupAt,
  dueAt,
  items: [{ itemId: first, quantity: 1 }],
});
beforeAll(async () => {
  borrower = (
    await db.user.create({
      data: { email: `${tag}@example.test`, name: tag, role: "BORROWER" },
    })
  ).id;
  officer = (
    await db.user.create({
      data: {
        email: `staff-${tag}@example.test`,
        name: `Staff ${tag}`,
        role: "OFFICER",
      },
    })
  ).id;
  category = (
    await db.category.create({
      data: { name: tag, maxQuantity: 1, requiresApproval: false },
    })
  ).id;
  [first, second] = await Promise.all(
    ["A", "B"].map(
      async (name) =>
        (
          await db.item.create({
            data: { name, totalStock: 1, categoryId: category },
          })
        ).id,
    ),
  );
});
afterAll(async () => {
  if (!borrower) return;
  await db.auditLog.deleteMany({
    where: { actorId: { in: [borrower, officer] } },
  });
  await db.notification.deleteMany({
    where: { userId: { in: [borrower, officer] } },
  });
  await db.loan.deleteMany({
    where: { borrowerId: { in: [borrower, officer] } },
  });
  if (category) {
    await db.item.deleteMany({ where: { categoryId: category } });
    await db.category.delete({ where: { id: category } });
  }
  await db.user.deleteMany({ where: { id: { in: [borrower, officer] } } });
});

it("commits exactly one concurrent last-unit reservation, requires approval for borrowers, and releases on cancellation", async () => {
  const results = await Promise.allSettled([
    submitLoan(borrower, input()),
    submitLoan(borrower, input()),
  ]);
  expect(results.filter((row) => row.status === "fulfilled")).toHaveLength(1);
  expect(
    results.find((row) => row.status === "rejected")?.reason,
  ).toMatchObject({ code: "INSUFFICIENT_STOCK" });
  const loan = await db.loan.findFirstOrThrow({
    where: { borrowerId: borrower },
  });
  // Regular borrowers always require approval even when category.requiresApproval is false.
  expect(loan.status).toBe("PENDING");
  expect(loan.code).toMatch(/^PJM-\d{8}-\d{4}$/);
  expect(await getOwnLoan("not-owner", loan.id)).toBeNull();
  await expect(cancelLoan("not-owner", loan.id)).rejects.toThrow();
  vi.mocked(deliverNotification).mockRejectedValueOnce(
    new Error("Mail offline"),
  );
  await cancelLoan(borrower, loan.id);
  await expect(cancelLoan(borrower, loan.id)).rejects.toThrow();
  expect(await db.auditLog.count({ where: { entityId: loan.id } })).toBe(2);
  expect(await db.notification.count({ where: { userId: borrower } })).toBe(2);
  const staffAuto = await submitLoan(officer, input());
  expect(staffAuto.status).toBe("APPROVED");
  await cancelLoan(officer, staffAuto.id);
  await db.category.update({
    where: { id: category },
    data: { requiresApproval: true },
  });
  const next = await submitLoan(borrower, input());
  expect(next.status).toBe("PENDING");
  await db.loan.update({
    where: { id: next.id },
    data: { status: "CHECKED_OUT" },
  });
  await expect(cancelLoan(borrower, next.id)).rejects.toThrow();
  expect(await listOwnLoans(borrower, "CHECKED_OUT")).toContainEqual(
    expect.objectContaining({ id: next.id }),
  );
  await db.loan.update({
    where: { id: next.id },
    data: { dueAt: new Date(Date.now() - 1000) },
  });
  expect(await listOwnLoans(borrower, "CHECKED_OUT")).toEqual([]);
  expect(await listOwnLoans(borrower, "OVERDUE")).toContainEqual(
    expect.objectContaining({ id: next.id }),
  );
});

it("rejects invalid schedules, category totals, duplicates, documents, inactive and damaged stock", async () => {
  for (const change of [
    { dueAt: pickupAt },
    { pickupAt: "2000-01-01T09:00" },
    { dueAt: wibMinute(new Date(Date.now() + 10 * 86400000)) },
    {
      items: [
        { itemId: first, quantity: 1 },
        { itemId: second, quantity: 1 },
      ],
    },
    {
      items: [
        { itemId: second, quantity: 1 },
        { itemId: second, quantity: 1 },
      ],
    },
    { documentUrl: "https://example.org/file.pdf" },
  ])
    await expect(
      submitLoan(borrower, { ...input(), ...change }),
    ).rejects.toThrow();
  const single = { ...input(), items: [{ itemId: second, quantity: 1 }] };
  await db.category.update({
    where: { id: category },
    data: { requiresDocument: true },
  });
  await expect(submitLoan(borrower, single)).rejects.toThrow(/dokumen/i);
  await db.category.update({
    where: { id: category },
    data: { requiresDocument: false },
  });
  for (const change of [
    { status: "INACTIVE" as const },
    { status: "ACTIVE" as const, unavailableStock: 1 },
  ]) {
    await db.item.update({ where: { id: second }, data: change });
    await expect(submitLoan(borrower, single)).rejects.toThrow(/stok|aktif/i);
  }
});
