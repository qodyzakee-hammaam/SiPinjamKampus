import type { ItemStatus } from "@/generated/prisma/enums";
import { CACHE_KEYS, cached, invalidateCache } from "@/lib/cache";
import { db } from "@/lib/db";
import { bumpSyncVersion } from "@/lib/realtime-sync";
import { itemSchema, stockAdjustmentSchema } from "@/lib/validators/item";
import { recordAuditLog } from "@/server/services/audit-service";
import { fromZodError, ServiceError } from "@/server/services/errors";

async function invalidateInventoryCaches() {
  await Promise.all([
    invalidateCache(
      CACHE_KEYS.categoriesList,
      CACHE_KEYS.bookableItems,
      CACHE_KEYS.managementItems,
    ),
    bumpSyncVersion("inventory", "admin"),
  ]);
}

export async function listItemsForManagement() {
  return cached(CACHE_KEYS.managementItems, 60, () =>
    db.item.findMany({
      orderBy: [{ status: "asc" }, { name: "asc" }],
      include: { category: true, _count: { select: { loanItems: true } } },
    }),
  );
}

export async function createItem(actorId: string, rawInput: unknown) {
  const parsed = itemSchema.safeParse(rawInput);
  if (!parsed.success) throw fromZodError(parsed.error);

  const result = await db.$transaction(
    async (tx) => {
      const category = await tx.category.findUnique({
        where: { id: parsed.data.categoryId },
      });
      if (!category) {
        throw new ServiceError(
          "CATEGORY_NOT_FOUND",
          "Kategori tidak ditemukan.",
          {
            status: 404,
            fieldErrors: {
              categoryId: ["Kategori yang dipilih tidak ditemukan."],
            },
          },
        );
      }

      const created = await tx.item.create({
        data: parsed.data,
        include: { category: true },
      });

      await recordAuditLog(tx, {
        actorId,
        action: "ITEM_CREATED",
        entity: "Item",
        entityId: created.id,
        meta: {
          name: created.name,
          categoryId: created.categoryId,
          totalStock: created.totalStock,
          unavailableStock: created.unavailableStock,
          status: created.status,
        },
      });

      return created;
    },
    { isolationLevel: "Serializable" },
  );
  await invalidateInventoryCaches();
  return result;
}

export async function updateItem(
  actorId: string,
  id: string,
  rawInput: unknown,
) {
  const parsed = itemSchema.safeParse(rawInput);
  if (!parsed.success) throw fromZodError(parsed.error);

  const result = await db.$transaction(
    async (tx) => {
      const existing = await tx.item.findUnique({ where: { id } });
      if (!existing) {
        throw new ServiceError("ITEM_NOT_FOUND", "Barang tidak ditemukan.", {
          status: 404,
        });
      }

      const category = await tx.category.findUnique({
        where: { id: parsed.data.categoryId },
      });
      if (!category) {
        throw new ServiceError(
          "CATEGORY_NOT_FOUND",
          "Kategori tidak ditemukan.",
          {
            status: 404,
            fieldErrors: {
              categoryId: ["Kategori yang dipilih tidak ditemukan."],
            },
          },
        );
      }

      if (existing.unavailableStock !== parsed.data.unavailableStock) {
        throw new ServiceError(
          "STOCK_REASON_REQUIRED",
          "Gunakan penyesuaian stok dan cantumkan alasannya.",
        );
      }
      const updated = await tx.item.update({
        where: { id },
        data: parsed.data,
        include: { category: true },
      });

      await recordAuditLog(tx, {
        actorId,
        action: "ITEM_UPDATED",
        entity: "Item",
        entityId: updated.id,
        meta: {
          before: {
            name: existing.name,
            categoryId: existing.categoryId,
            totalStock: existing.totalStock,
            unavailableStock: existing.unavailableStock,
            status: existing.status,
            location: existing.location,
          },
          after: {
            name: updated.name,
            categoryId: updated.categoryId,
            totalStock: updated.totalStock,
            unavailableStock: updated.unavailableStock,
            status: updated.status,
            location: updated.location,
          },
        },
      });

      return updated;
    },
    { isolationLevel: "Serializable" },
  );
  await invalidateInventoryCaches();
  return result;
}

export async function adjustUnavailableStock(
  actorId: string,
  id: string,
  rawInput: unknown,
) {
  const parsed = stockAdjustmentSchema.safeParse(rawInput);
  if (!parsed.success) throw fromZodError(parsed.error);

  const result = await db.$transaction(
    async (tx) => {
      const existing = await tx.item.findUnique({ where: { id } });
      if (!existing) {
        throw new ServiceError("ITEM_NOT_FOUND", "Barang tidak ditemukan.", {
          status: 404,
        });
      }

      if (parsed.data.unavailableStock > existing.totalStock) {
        throw new ServiceError(
          "INVALID_STOCK",
          "Stok tidak tersedia tidak boleh melebihi total stok barang.",
          {
            status: 400,
            fieldErrors: {
              unavailableStock: [
                `Maksimal ${existing.totalStock} unit sesuai total stok.`,
              ],
            },
          },
        );
      }

      const updated = await tx.item.update({
        where: { id },
        data: { unavailableStock: parsed.data.unavailableStock },
        include: { category: true },
      });

      await recordAuditLog(tx, {
        actorId,
        action: "ITEM_STOCK_ADJUSTED",
        entity: "Item",
        entityId: updated.id,
        meta: {
          name: updated.name,
          previousUnavailableStock: existing.unavailableStock,
          newUnavailableStock: updated.unavailableStock,
          totalStock: updated.totalStock,
          reason: parsed.data.reason,
        },
      });

      return updated;
    },
    { isolationLevel: "Serializable" },
  );
  await invalidateInventoryCaches();
  return result;
}

export async function toggleItemStatus(
  actorId: string,
  id: string,
  status: ItemStatus,
) {
  if (status !== "ACTIVE" && status !== "INACTIVE")
    throw new ServiceError("INVALID_STATUS", "Status barang tidak valid.");
  const result = await db.$transaction(
    async (tx) => {
      const existing = await tx.item.findUnique({ where: { id } });
      if (!existing) {
        throw new ServiceError("ITEM_NOT_FOUND", "Barang tidak ditemukan.", {
          status: 404,
        });
      }

      const updated = await tx.item.update({
        where: { id },
        data: { status },
      });

      await recordAuditLog(tx, {
        actorId,
        action: "ITEM_STATUS_CHANGED",
        entity: "Item",
        entityId: updated.id,
        meta: {
          name: updated.name,
          previousStatus: existing.status,
          newStatus: updated.status,
        },
      });

      return updated;
    },
    { isolationLevel: "Serializable" },
  );
  await invalidateInventoryCaches();
  return result;
}

export async function deleteOrDeactivateItem(actorId: string, id: string) {
  const result = await db.$transaction(
    async (tx) => {
      const existing = await tx.item.findUnique({
        where: { id },
        include: { _count: { select: { loanItems: true } } },
      });
      if (!existing) {
        throw new ServiceError("ITEM_NOT_FOUND", "Barang tidak ditemukan.", {
          status: 404,
        });
      }

      if (existing._count.loanItems > 0) {
        const updated = await tx.item.update({
          where: { id },
          data: { status: "INACTIVE" },
        });
        await recordAuditLog(tx, {
          actorId,
          action: "ITEM_DEACTIVATED",
          entity: "Item",
          entityId: id,
          meta: {
            name: existing.name,
            reason: "Memiliki riwayat peminjaman sehingga dinonaktifkan.",
          },
        });
        return { deactivated: true, item: updated };
      }

      await tx.item.delete({ where: { id } });
      await recordAuditLog(tx, {
        actorId,
        action: "ITEM_DELETED",
        entity: "Item",
        entityId: id,
        meta: { name: existing.name },
      });
      return { deactivated: false, item: null };
    },
    { isolationLevel: "Serializable" },
  );
  await invalidateInventoryCaches();
  return result;
}
