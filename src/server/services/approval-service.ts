import { z } from "zod";
import { invalidateDashboardCache } from "@/lib/cache";
import { db } from "@/lib/db";
import { bumpSyncVersion } from "@/lib/realtime-sync";
import { ApprovalDecision } from "@/generated/prisma/enums";
import { canTransition } from "./loan-state";
import { recordChange, deliverCommitted } from "./booking-service";
import { ServiceError, fromZodError } from "./errors";

const decisionSchema = z
  .object({
    id: z.string().min(1).max(128),
    version: z.iso.datetime(),
    decision: z.enum(ApprovalDecision),
    reason: z.string().trim().max(2000, "Alasan maksimal 2000 karakter."),
  })
  .refine((value) => value.decision !== "REJECTED" || value.reason.length > 0, {
    path: ["reason"],
    message: "Alasan penolakan wajib diisi.",
  });

export function pendingLoans() {
  return db.loan.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    include: {
      borrower: { select: { name: true, identityNo: true } },
      items: { include: { item: { select: { name: true } } } },
    },
  });
}

export async function decideLoan(actorId: string, input: unknown) {
  const parsed = decisionSchema.safeParse(input);
  if (!parsed.success) throw fromZodError(parsed.error);
  const { id, version, decision, reason } = parsed.data;
  const status = decision === "REVISION" ? "DRAFT" : decision;
  const notification = await db.$transaction(async (tx) => {
    if (!canTransition("PENDING", status))
      throw new ServiceError("INVALID_TRANSITION", "Keputusan tidak valid.");
    const [loan] = await tx.loan.updateManyAndReturn({
      where: { id, status: "PENDING", updatedAt: new Date(version) },
      data: { status },
    });
    if (!loan)
      throw new ServiceError(
        "STALE_DECISION",
        "Pengajuan sudah berubah. Muat ulang antrean.",
      );
    await tx.approval.create({
      data: {
        loanId: id,
        approverId: actorId,
        decision,
        reason: reason || null,
      },
    });
    const label = {
      REVISION: "perlu revisi",
      APPROVED: "disetujui",
      REJECTED: "ditolak",
    }[decision];
    return recordChange(
      tx,
      loan,
      `LOAN_${decision}`,
      reason ? `${label}: ${reason}` : label,
      actorId,
    );
  });
  await Promise.all([
    invalidateDashboardCache(),
    bumpSyncVersion("loans", "admin"),
  ]);
  await deliverCommitted(notification.id);
}
