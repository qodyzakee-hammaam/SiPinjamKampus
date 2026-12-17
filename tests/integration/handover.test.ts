import { expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { handoverPhotoReference } from "@/lib/storage/handover-photo";
import { recordHandover } from "@/server/services/handover-service";

vi.mock("@/server/services/notification-delivery", () => ({
  deliverNotification: vi.fn(),
}));

it.each(["CHECKED_OUT", "OVERDUE"] as const)(
  "returns %s units exactly once and preserves the checkout record",
  async (returnFrom) => {
    const code = crypto.randomUUID();
    const officer = await db.user.create({
      data: { name: code, email: `${code}@test.invalid`, role: "OFFICER" },
    });
    const category = await db.category.create({ data: { name: code } });
    const item = await db.item.create({
      data: { name: code, totalStock: 5, categoryId: category.id },
    });
    const loan = await db.loan.create({
      data: {
        borrowerId: officer.id,
        code,
        purpose: code,
        pickupAt: new Date(),
        dueAt: new Date(Date.now() + 3600000),
        status: "APPROVED",
        items: { create: { itemId: item.id, quantity: 4 } },
      },
    });
    const checkout = {
      loanId: loan.id,
      type: "CHECKOUT",
      notes: "Kondisi awal",
      photoUrls: [
        handoverPhotoReference(
          `handovers/${officer.id}/${crypto.randomUUID()}.png`,
        ),
      ],
      lines: [{ itemId: item.id, condition: "GOOD", quantity: 4 }],
    };
    try {
      for (const invalid of [
        { type: "RETURN" },
        { lines: [] },
        { photoUrls: [] },
        { photoUrls: ["photo/other"] },
        { lines: [{ ...checkout.lines[0], quantity: 3 }] },
        { lines: [{ ...checkout.lines[0], itemId: "other" }] },
      ]) {
        await expect(
          recordHandover(officer.id, { ...checkout, ...invalid }),
        ).rejects.toThrow();
      }
      const checkoutId = await recordHandover(officer.id, checkout);
      await expect(recordHandover(officer.id, checkout)).rejects.toThrow();
      const original = await db.handover.findUniqueOrThrow({
        where: { id: checkoutId },
        include: { lines: true },
      });
      if (returnFrom === "OVERDUE")
        await db.loan.update({
          where: { id: loan.id },
          data: { status: "OVERDUE" },
        });
      const returned = {
        ...checkout,
        type: "RETURN",
        lines: ["GOOD", "MINOR_DAMAGE", "DAMAGED", "LOST"].map((condition) => ({
          condition,
          itemId: item.id,
          quantity: 1,
        })),
      };
      const results = await Promise.allSettled([
        recordHandover(officer.id, returned),
        recordHandover(officer.id, returned),
      ]);
      expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
      expect(
        await db.handover.findUnique({
          where: { id: checkoutId },
          include: { lines: true },
        }),
      ).toEqual(original);
      expect(
        await db.item.findUnique({ where: { id: item.id } }),
      ).toMatchObject({ unavailableStock: 2 });
      expect(
        await db.loan.findUnique({ where: { id: loan.id } }),
      ).toMatchObject({ status: "RETURNED" });
      expect(
        await db.auditLog.count({
          where: { entityId: item.id, actorId: officer.id },
        }),
      ).toBe(1);
      expect(
        await db.auditLog.count({
          where: { entityId: loan.id, actorId: officer.id },
        }),
      ).toBe(2);
      expect(
        await db.notification.count({ where: { userId: officer.id } }),
      ).toBe(2);
    } finally {
      await db.handoverLine.deleteMany({
        where: { handover: { loanId: loan.id } },
      });
      await db.handover.deleteMany({ where: { loanId: loan.id } });
      await db.notification.deleteMany({ where: { userId: officer.id } });
      await db.auditLog.deleteMany({ where: { actorId: officer.id } });
      await db.loan.delete({ where: { id: loan.id } });
      await db.item.delete({ where: { id: item.id } });
      await db.category.delete({ where: { id: category.id } });
      await db.user.delete({ where: { id: officer.id } });
    }
  },
);
