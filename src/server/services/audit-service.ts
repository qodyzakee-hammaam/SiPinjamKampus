import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { bumpSyncVersion } from "@/lib/realtime-sync";
import { pruneAuditLogsSchema } from "@/lib/validators/audit";
import { fromZodError } from "@/server/services/errors";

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

const DAY_MS = 86_400_000;

/**
 * Deletes audit logs matching a retention cutoff or Jakarta (WIB) date range,
 * then writes a single `AUDIT_LOGS_PRUNED` entry when rows were removed.
 */
export async function pruneAuditLogs(
  actorId: string,
  rawInput: unknown,
  now = new Date(),
): Promise<{ deletedCount: number }> {
  const parsed = pruneAuditLogsSchema.safeParse(rawInput);
  if (!parsed.success) throw fromZodError(parsed.error);

  const data = parsed.data;
  const createdAtFilter: Prisma.DateTimeFilter =
    data.mode === "older_than_days"
      ? { lt: new Date(now.getTime() - data.days * DAY_MS) }
      : {
          gte: new Date(`${data.from}T00:00:00+07:00`),
          lt: new Date(
            new Date(`${data.to}T00:00:00+07:00`).getTime() + DAY_MS,
          ),
        };

  const result = await db.$transaction(async (tx) => {
    const { count } = await tx.auditLog.deleteMany({
      where: { createdAt: createdAtFilter },
    });

    if (count > 0) {
      await recordAuditLog(tx, {
        actorId,
        action: "AUDIT_LOGS_PRUNED",
        entity: "AuditLog",
        entityId: "retention",
        meta:
          data.mode === "older_than_days"
            ? {
                mode: data.mode,
                days: data.days,
                cutoffIso: (createdAtFilter.lt as Date).toISOString(),
                deletedCount: count,
              }
            : {
                mode: data.mode,
                from: data.from,
                to: data.to,
                deletedCount: count,
              },
      });
    }

    return { deletedCount: count };
  });
  if (result.deletedCount > 0) {
    await bumpSyncVersion("admin");
  }
  return result;
}
