import { expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { wibMinute } from "@/lib/catalog-dates";
import { submitLoan, cancelLoan } from "@/server/services/booking-service";
import { decideLoan } from "@/server/services/approval-service";

vi.mock("@/server/services/notification-delivery", () => ({
  deliverNotification: vi.fn(),
}));

it("releases stock for revision, reserves again on owner resubmission, and records decisions exactly once", async () => {
  const tag = crypto.randomUUID();
  const borrower = await db.user.create({
    data: { name: tag, email: `${tag}@test.invalid` },
  });
  const reviewer = await db.user.create({
    data: { name: tag, email: `r${tag}@test.invalid`, role: "APPROVER" },
  });
  const category = await db.category.create({
    data: { name: tag, requiresApproval: true },
  });
  const item = await db.item.create({
    data: { name: tag, categoryId: category.id, totalStock: 1 },
  });
  const input = {
    purpose: "Diskusi",
    eventName: "Forum",
    contactPhone: "08123456789",
    pickupAt: wibMinute(new Date(Date.now() + 86400000)),
    dueAt: wibMinute(new Date(Date.now() + 90000000)),
    items: [{ itemId: item.id, quantity: 1 }],
  };
  try {
    const loan = await submitLoan(borrower.id, input);
    const decide = (decision: string, reason: string) =>
      decideLoan(reviewer.id, {
        id: loan.id,
        version: loan.updatedAt.toISOString(),
        decision,
        reason,
      });
    await expect(decide("REJECTED", "  ")).rejects.toThrow(/alasan/i);
    await decide("REVISION", "Lengkapi tujuan");
    const draft = await db.loan.findUniqueOrThrow({ where: { id: loan.id } });
    const revision = { id: loan.id, version: draft.updatedAt.toISOString() };
    const competing = await submitLoan(borrower.id, input);
    await expect(submitLoan(borrower.id, input, revision)).rejects.toThrow(
      /stok/i,
    );
    await cancelLoan(borrower.id, competing.id);
    await expect(submitLoan(reviewer.id, input, revision)).rejects.toThrow();
    const edited = await submitLoan(
      borrower.id,
      { ...input, purpose: "Diskusi fakultas" },
      revision,
    );
    expect(edited).toMatchObject({
      id: loan.id,
      code: loan.code,
      purpose: "Diskusi fakultas",
      status: "PENDING",
    });
    await expect(decide("APPROVED", "")).rejects.toThrow();
    const reject = () =>
      decideLoan(reviewer.id, {
        id: loan.id,
        version: edited.updatedAt.toISOString(),
        decision: "REJECTED",
        reason: "Jadwal berubah",
      });
    const results = await Promise.allSettled([reject(), reject()]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await db.approval.count({ where: { loanId: loan.id } })).toBe(2);
    expect(
      await db.auditLog.count({
        where: { entityId: loan.id, actorId: reviewer.id },
      }),
    ).toBe(2);
    expect(
      await db.notification.findFirst({
        where: { userId: borrower.id, type: "LOAN_REJECTED" },
      }),
    ).toMatchObject({ message: expect.stringContaining("Jadwal berubah") });
  } finally {
    await db.approval.deleteMany({ where: { approverId: reviewer.id } });
    await db.notification.deleteMany({ where: { userId: borrower.id } });
    await db.auditLog.deleteMany({
      where: { actorId: { in: [reviewer.id, borrower.id] } },
    });
    await db.loan.deleteMany({ where: { borrowerId: borrower.id } });
    await db.item.delete({ where: { id: item.id } });
    await db.category.delete({ where: { id: category.id } });
    await db.user.deleteMany({
      where: { id: { in: [reviewer.id, borrower.id] } },
    });
  }
});
