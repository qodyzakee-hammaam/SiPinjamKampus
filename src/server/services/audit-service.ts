import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

export interface AuditEntryInput {
  actorId?: string | null;
  action: string;
  entity: string;
  entityId: string;
  meta?: Prisma.InputJsonValue;
}

export async function recordAuditLog(
  tx: Prisma.TransactionClient,
  entry: AuditEntryInput,
) {
  return tx.auditLog.create({
    data: {
      actorId: entry.actorId ?? null,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId,
      meta: entry.meta,
    },
  });
}

export async function listRecentAuditLogs(limit = 50) {
  return db.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
