import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
import type { LoanStatus } from "@/generated/prisma/enums";
import {
  CACHE_KEYS,
  cached,
  invalidateCache,
  invalidateDashboardCache,
} from "@/lib/cache";
import { db } from "@/lib/db";
import { bumpSyncVersion } from "@/lib/realtime-sync";
import { wibMinute } from "@/lib/catalog-dates";
import { isLoanDocumentForUser } from "@/lib/storage/loan-document";
import { loanSchema } from "@/lib/validators/loan";
import { getAvailability } from "./availability-service";
import { recordAuditLog } from "./audit-service";
import { fromZodError, ServiceError } from "./errors";
import { deliverNotification } from "./notification-delivery";
import { allowedPreviousStatuses, canTransition } from "./loan-state";

async function nextCode(tx: Prisma.TransactionClient) {
  const day = wibMinute(new Date()).slice(0, 10).replaceAll("-", "");
  const prefix = `PJM-${day}-`;
  // Also serialize numbering for bookings that have no inventory rows in common.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(134704672, ${Number(day)}::integer)`;
  const previous = await tx.loan.findFirst({
    where: { code: { startsWith: prefix } },
    orderBy: { code: "desc" },
    select: { code: true },
  });
  const number = previous ? Number(previous.code.slice(prefix.length)) + 1 : 1;
  if (number > 9999 || !Number.isInteger(number))
    throw new ServiceError(
      "CODE_LIMIT",
      "Nomor pengajuan hari ini tidak tersedia.",
    );
  return prefix + String(number).padStart(4, "0");
}

export async function recordChange(
  tx: Prisma.TransactionClient,
  loan: { id: string; code: string; borrowerId: string; status: LoanStatus },
  type: string,
  message: string,
  actorId = loan.borrowerId,
) {
  await recordAuditLog(tx, {
    actorId,
    entity: "Loan",
    entityId: loan.id,
    action: type,
    meta: { status: loan.status },
  });
  return tx.notification.create({
    data: {
      userId: loan.borrowerId,
      type,
      message: `Peminjaman ${loan.code} ${message}.`,
    },
    select: { id: true },
  });
}

export async function deliverCommitted(id: string) {
  try {
    await deliverNotification(id);
  } catch {
    // The durable notification remains unsent; a mail failure must not prompt a duplicate booking.
    console.error("Pengiriman notifikasi peminjaman gagal.", id);
  }
}

export type Revision = { id: string; version: string };

export async function submitLoan(
  borrowerId: string,
  input: unknown,
  revision?: Revision,
) {
  if (
    revision !== undefined &&
    !z
      .object({ id: z.string().min(1).max(128), version: z.iso.datetime() })
      .safeParse(revision).success
  )
    throw new ServiceError("INVALID_REVISION", "Referensi revisi tidak valid.");
  const parsed = loanSchema.safeParse(input);
  if (!parsed.success) throw fromZodError(parsed.error);
  const { items, documentUrl, ...fields } = parsed.data;
  const { loan, notification } = await db.$transaction(
    async (tx) => {
      // Lock the draft before stock checks without reserving its old cart.
      const draft =
        revision &&
        (
          await tx.loan.updateManyAndReturn({
            where: {
              id: revision.id,
              borrowerId,
              status: "DRAFT",
              updatedAt: new Date(revision.version),
            },
            data: { updatedAt: new Date() },
          })
        )[0];
      if (revision && (!draft || !canTransition(draft.status, "PENDING")))
        throw new ServiceError(
          "INVALID_REVISION",
          "Pengajuan tidak dapat direvisi. Muat ulang halaman.",
        );
      if (
        documentUrl &&
        documentUrl !== draft?.documentUrl &&
        !isLoanDocumentForUser(documentUrl, borrowerId)
      )
        throw new ServiceError(
          "INVALID_DOCUMENT",
          "Dokumen pendukung tidak valid.",
        );
      const ids = items.map((item) => item.itemId);
      // Acquire inventory locks in one deterministic order before reading reservations.
      await tx.$queryRaw`SELECT id FROM "Item" WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`;
      const rows = await tx.item.findMany({
        where: { id: { in: ids } },
        include: { category: true },
      });
      const inventory = new Map(rows.map((row) => [row.id, row]));
      const totals = new Map<string, number>();
      for (const { itemId, quantity } of items) {
        const row = inventory.get(itemId);
        if (!row || row.status !== "ACTIVE")
          throw new ServiceError(
            "INACTIVE_ITEM",
            "Barang tidak ditemukan atau tidak aktif.",
          );
        const category = row.category;
        if (category.requiresDocument && !documentUrl)
          throw new ServiceError(
            "DOCUMENT_REQUIRED",
            `Kategori ${category.name} memerlukan dokumen pendukung.`,
          );
        if (
          +fields.dueAt - +fields.pickupAt >
          category.maxDurationDays * 86400000
        )
          throw new ServiceError(
            "DURATION_LIMIT",
            `Durasi maksimal kategori ${category.name} adalah ${category.maxDurationDays} hari.`,
          );
        const total = (totals.get(category.id) ?? 0) + quantity;
        if (total > category.maxQuantity)
          throw new ServiceError(
            "QUANTITY_LIMIT",
            `Jumlah maksimal kategori ${category.name} adalah ${category.maxQuantity} unit.`,
          );
        totals.set(category.id, total);
        if (
          quantity >
          (await getAvailability(itemId, fields.pickupAt, fields.dueAt, tx))
        )
          throw new ServiceError(
            "INSUFFICIENT_STOCK",
            `Stok ${row.name} tidak cukup untuk jadwal tersebut.`,
          );
      }
      const borrower = await tx.user.findUnique({
        where: { id: borrowerId },
        select: { role: true },
      });
      const pending =
        Boolean(draft) ||
        borrower?.role === "BORROWER" ||
        rows.some((row) => row.category.requiresApproval);
      const data = { ...fields, documentUrl: documentUrl || null };
      const loan = draft
        ? await tx.loan.update({
            where: { id: draft.id },
            data: {
              ...data,
              status: "PENDING",
              items: { deleteMany: {}, create: items },
            },
          })
        : await tx.loan.create({
            data: {
              ...data,
              borrowerId,
              items: { create: items },
              code: await nextCode(tx),
              status: pending ? "PENDING" : "APPROVED",
            },
          });
      const notification = await recordChange(
        tx,
        loan,
        pending ? "LOAN_SUBMITTED" : "LOAN_APPROVED",
        pending ? "menunggu persetujuan" : "disetujui secara otomatis",
      );
      return { loan, notification };
    },
    { isolationLevel: "ReadCommitted" },
  );
  await Promise.all([
    invalidateCache(CACHE_KEYS.managementItems),
    invalidateDashboardCache(),
    bumpSyncVersion("loans", "admin"),
  ]);
  await deliverCommitted(notification.id);
  return loan;
}

export async function cancelLoan(borrowerId: string, id: string) {
  const notification = await db.$transaction(async (tx) => {
    const [loan] = await tx.loan.updateManyAndReturn({
      where: {
        id,
        borrowerId,
        status: { in: allowedPreviousStatuses("CANCELLED") },
        pickupAt: { gt: new Date() },
      },
      data: { status: "CANCELLED", cancelReason: "Dibatalkan oleh peminjam." },
    });
    if (!loan)
      throw new ServiceError(
        "CANNOT_CANCEL",
        "Peminjaman tidak ditemukan atau tidak dapat dibatalkan.",
      );
    return recordChange(tx, loan, "LOAN_CANCELLED", "dibatalkan oleh peminjam");
  });
  await Promise.all([
    invalidateCache(CACHE_KEYS.managementItems),
    invalidateDashboardCache(),
    bumpSyncVersion("loans", "admin"),
  ]);
  await deliverCommitted(notification.id);
}

export function listBookableItems() {
  return cached(CACHE_KEYS.bookableItems, 120, () =>
    db.item.findMany({
      where: { status: "ACTIVE" },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        category: {
          select: {
            requiresDocument: true,
            name: true,
            maxQuantity: true,
            maxDurationDays: true,
          },
        },
      },
    }),
  );
}

export function listOwnLoans(borrowerId: string, status?: LoanStatus) {
  const now = new Date();
  let filter: Prisma.LoanWhereInput = { status };
  if (status === "OVERDUE")
    filter = {
      OR: [{ status }, { status: "CHECKED_OUT", dueAt: { lt: now } }],
    };
  if (status === "CHECKED_OUT") filter = { status, dueAt: { gte: now } };
  return db.loan.findMany({
    where: { borrowerId, ...filter },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      code: true,
      status: true,
      pickupAt: true,
      dueAt: true,
      eventName: true,
      handovers: {
        select: { id: true, type: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
}
export function getOwnLoan(borrowerId: string, id: string) {
  return db.loan.findFirst({
    where: { id, borrowerId },
    include: {
      handovers: {
        select: { id: true, type: true },
        orderBy: { createdAt: "asc" },
      },
      approvals: { orderBy: { decidedAt: "desc" } },
      items: { include: { item: { select: { name: true } } } },
    },
  });
}
