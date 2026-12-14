import { z } from "zod";
import {
  CACHE_KEYS,
  invalidateCache,
  invalidateDashboardCache,
} from "@/lib/cache";
import { db } from "@/lib/db";
import { bumpSyncVersion } from "@/lib/realtime-sync";
import { conditions } from "@/lib/handover";
import { isHandoverPhotoForOfficer } from "@/lib/storage/handover-photo";
import { allowedPreviousStatuses } from "./loan-state";
import { ServiceError } from "./errors";
import { recordChange, deliverCommitted } from "./booking-service";
import { recordAuditLog } from "./audit-service";

const schema = z.object({
  loanId: z.string().min(1).max(128),
  type: z.enum(["CHECKOUT", "RETURN"]),
  notes: z.string().trim().max(2000),
  photoUrls: z.array(z.string().min(1).max(2048)).min(1).max(5),
  lines: z
    .array(
      z.object({
        itemId: z.string().min(1).max(128),
        condition: z.enum(conditions),
        quantity: z.int().positive(),
      }),
    )
    .min(1),
});

export async function recordHandover(actorId: string, input: unknown) {
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    throw new ServiceError(
      "INVALID_HANDOVER",
      "Periksa jumlah barang, catatan, dan 1–5 foto kondisi.",
    );
  const { loanId, type, lines, notes, photoUrls } = parsed.data;
  if (
    new Set(photoUrls).size !== photoUrls.length ||
    !photoUrls.every((url) => isHandoverPhotoForOfficer(url, actorId))
  )
    throw new ServiceError(
      "INVALID_PHOTO",
      "Foto harus berbeda dan diunggah oleh petugas yang sedang bertugas.",
    );
  const checkout = type === "CHECKOUT";
  const status = checkout ? "CHECKED_OUT" : "RETURNED";
  const { receipt, notification } = await db.$transaction(async (tx) => {
    const [loan] = await tx.loan.updateManyAndReturn({
      where: { id: loanId, status: { in: allowedPreviousStatuses(status) } },
      data: { status },
    });
    if (!loan)
      throw new ServiceError(
        "INVALID_TRANSITION",
        "Status peminjaman sudah berubah atau tidak sesuai.",
      );
    const items = await tx.loanItem.findMany({
      where: { loanId },
      include: { item: { select: { name: true } } },
      orderBy: { itemId: "asc" },
    });
    const invalidCounts = () =>
      new ServiceError(
        "INVALID_QUANTITY",
        "Jumlah tiap kondisi harus sesuai dengan daftar barang yang dipinjam.",
      );
    const names = new Map(items.map((row) => [row.itemId, row.item.name]));
    const snapshots = lines.map((line) => {
      const itemName = names.get(line.itemId);
      if (itemName === undefined) throw invalidCounts();
      return { ...line, itemName };
    });
    for (const item of items) {
      const group = lines.filter((line) => line.itemId === item.itemId);
      if (
        new Set(group.map((line) => line.condition)).size !== group.length ||
        group.reduce((sum, line) => sum + line.quantity, 0) !== item.quantity
      )
        throw invalidCounts();
      const incident = group.filter(
        (line) => line.condition === "DAMAGED" || line.condition === "LOST",
      );
      const quantity = incident.reduce((sum, line) => sum + line.quantity, 0);
      if (!checkout && quantity) {
        const stock = await tx.item.update({
          where: { id: item.itemId },
          data: { unavailableStock: { increment: quantity } },
        });
        if (stock.unavailableStock > stock.totalStock)
          throw new ServiceError(
            "INVALID_STOCK",
            "Jumlah insiden melebihi stok barang. Periksa penyesuaian stok.",
          );
        await recordAuditLog(tx, {
          actorId,
          action: "HANDOVER_INCIDENT",
          entity: "Item",
          entityId: item.itemId,
          meta: { loanId, incident, notes },
        });
      }
    }
    const condition = conditions.findLast((value) =>
      lines.some((line) => line.condition === value),
    )!;
    const receipt = await tx.handover.create({
      data: {
        loanId,
        officerId: actorId,
        type,
        notes: notes || null,
        photoUrls,
        condition,
        lines: { create: snapshots },
      },
      select: { id: true },
    });
    const notification = await recordChange(
      tx,
      loan,
      `LOAN_${status}`,
      checkout ? "telah diambil" : "telah dikembalikan",
      actorId,
    );
    return { receipt, notification };
  });
  await Promise.all([
    invalidateCache(CACHE_KEYS.managementItems),
    invalidateDashboardCache(),
    bumpSyncVersion("loans", "inventory", "admin"),
  ]);
  await deliverCommitted(notification.id);
  return receipt.id;
}

export function officerLoans() {
  return db.loan.findMany({
    where: {
      OR: [
        { status: { in: ["APPROVED", "CHECKED_OUT", "OVERDUE"] } },
        { handovers: { some: {} } },
      ],
    },
    select: {
      id: true,
      code: true,
      status: true,
      pickupAt: true,
      dueAt: true,
      borrower: { select: { name: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export function handoverLoan(id: string) {
  return db.loan.findUnique({
    where: { id },
    include: {
      borrower: { select: { name: true, identityNo: true } },
      items: { include: { item: { select: { name: true } } } },
      handovers: { orderBy: { createdAt: "asc" }, include: { lines: true } },
    },
  });
}

export function handoverReceipt(
  id: string,
  loanId: string,
  borrowerId?: string,
) {
  return db.handover.findFirst({
    where: { id, loanId, loan: { borrowerId } },
    include: {
      lines: true,
      officer: { select: { name: true } },
      loan: {
        include: {
          borrower: { select: { name: true, identityNo: true } },
          items: { include: { item: { select: { name: true } } } },
        },
      },
    },
  });
}
