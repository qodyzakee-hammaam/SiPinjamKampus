import { afterEach, describe, expect, it, vi } from "vitest";
import { pruneAuditLogs } from "@/server/services/audit-service";
import { ServiceError } from "@/server/services/errors";

const deleteMany = vi.hoisted(() => vi.fn());
const createLog = vi.hoisted(() => vi.fn());

vi.mock("@/lib/db", () => ({
  db: {
    $transaction: vi.fn(
      async (
        fn: (tx: {
          auditLog: {
            deleteMany: typeof deleteMany;
            create: typeof createLog;
          };
        }) => unknown,
      ) => fn({ auditLog: { deleteMany, create: createLog } }),
    ),
  },
}));

afterEach(() => {
  vi.resetAllMocks();
});

describe("pruneAuditLogs", () => {
  it("deletes logs older than the specified retention days and records one audit entry", async () => {
    deleteMany.mockResolvedValue({ count: 12 });
    createLog.mockResolvedValue({ id: "audit-meta-1" });
    const now = new Date("2026-12-14T10:00:00.000Z");

    const result = await pruneAuditLogs(
      "admin-1",
      { mode: "older_than_days", days: 30 },
      now,
    );

    expect(result).toEqual({ deletedCount: 12 });
    const expectedCutoff = new Date(now.getTime() - 30 * 86_400_000);
    expect(deleteMany).toHaveBeenCalledWith({
      where: { createdAt: { lt: expectedCutoff } },
    });
    expect(createLog).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: "admin-1",
        action: "AUDIT_LOGS_PRUNED",
        entity: "AuditLog",
        entityId: "retention",
        meta: expect.objectContaining({
          mode: "older_than_days",
          days: 30,
          deletedCount: 12,
        }),
      }),
    });
  });

  it("deletes logs within an inclusive Jakarta (WIB) date range", async () => {
    deleteMany.mockResolvedValue({ count: 4 });
    createLog.mockResolvedValue({ id: "audit-meta-2" });

    const result = await pruneAuditLogs("admin-1", {
      mode: "date_range",
      from: "2026-11-01",
      to: "2026-11-30",
    });

    expect(result).toEqual({ deletedCount: 4 });
    expect(deleteMany).toHaveBeenCalledWith({
      where: {
        createdAt: {
          gte: new Date("2026-11-01T00:00:00+07:00"),
          lt: new Date("2026-12-01T00:00:00+07:00"),
        },
      },
    });
    expect(createLog).toHaveBeenCalledTimes(1);
  });

  it("does not write an audit entry when no logs matched the period", async () => {
    deleteMany.mockResolvedValue({ count: 0 });

    const result = await pruneAuditLogs("admin-1", {
      mode: "older_than_days",
      days: 90,
    });

    expect(result).toEqual({ deletedCount: 0 });
    expect(createLog).not.toHaveBeenCalled();
  });

  it("rejects invalid retention days and reversed date ranges", async () => {
    for (const invalid of [
      { mode: "older_than_days", days: 0 },
      { mode: "older_than_days", days: 4000 },
      { mode: "date_range", from: "2026-12-10", to: "2026-12-01" },
      { mode: "date_range", from: "2026-02-30", to: "2026-03-01" },
    ]) {
      await expect(pruneAuditLogs("admin-1", invalid)).rejects.toBeInstanceOf(
        ServiceError,
      );
    }
    expect(deleteMany).not.toHaveBeenCalled();
  });
});
