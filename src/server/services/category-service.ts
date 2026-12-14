import { Prisma } from "@/generated/prisma/client";
import { CACHE_KEYS, cached, invalidateCache } from "@/lib/cache";
import { db } from "@/lib/db";
import { bumpSyncVersion } from "@/lib/realtime-sync";
import { categorySchema } from "@/lib/validators/category";
import { recordAuditLog } from "@/server/services/audit-service";
import { fromZodError, ServiceError } from "@/server/services/errors";

export async function listCategories() {
  return cached(CACHE_KEYS.categoriesList, 120, () =>
    db.category.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { items: true } } },
    }),
  );
}

export async function createCategory(actorId: string, rawInput: unknown) {
  const parsed = categorySchema.safeParse(rawInput);
  if (!parsed.success) throw fromZodError(parsed.error);

  try {
    const result = await db.$transaction(async (tx) => {
      const created = await tx.category.create({
        data: parsed.data,
      });
      await recordAuditLog(tx, {
        actorId,
        action: "CATEGORY_CREATED",
        entity: "Category",
        entityId: created.id,
        meta: {
          name: created.name,
          maxDurationDays: created.maxDurationDays,
          maxQuantity: created.maxQuantity,
          requiresApproval: created.requiresApproval,
          requiresDocument: created.requiresDocument,
        },
      });
      return created;
    });
    await Promise.all([
      invalidateCache(
        CACHE_KEYS.categoriesList,
        CACHE_KEYS.bookableItems,
        CACHE_KEYS.managementItems,
      ),
      bumpSyncVersion("inventory", "admin"),
    ]);
    return result;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ServiceError("CATEGORY_EXISTS", "Nama kategori sudah ada.", {
        status: 409,
        fieldErrors: { name: ["Nama kategori sudah digunakan."] },
      });
    }
    throw error;
  }
}

export async function updateCategory(
  actorId: string,
  id: string,
  rawInput: unknown,
) {
  const parsed = categorySchema.safeParse(rawInput);
  if (!parsed.success) throw fromZodError(parsed.error);

  try {
    const result = await db.$transaction(async (tx) => {
      const existing = await tx.category.findUnique({ where: { id } });
      if (!existing) {
        throw new ServiceError(
          "CATEGORY_NOT_FOUND",
          "Kategori tidak ditemukan.",
          {
            status: 404,
          },
        );
      }

      const updated = await tx.category.update({
        where: { id },
        data: parsed.data,
      });

      await recordAuditLog(tx, {
        actorId,
        action: "CATEGORY_UPDATED",
        entity: "Category",
        entityId: updated.id,
        meta: {
          before: {
            name: existing.name,
            maxDurationDays: existing.maxDurationDays,
            maxQuantity: existing.maxQuantity,
            requiresApproval: existing.requiresApproval,
            requiresDocument: existing.requiresDocument,
          },
          after: {
            name: updated.name,
            maxDurationDays: updated.maxDurationDays,
            maxQuantity: updated.maxQuantity,
            requiresApproval: updated.requiresApproval,
            requiresDocument: updated.requiresDocument,
          },
        },
      });

      return updated;
    });
    await Promise.all([
      invalidateCache(
        CACHE_KEYS.categoriesList,
        CACHE_KEYS.bookableItems,
        CACHE_KEYS.managementItems,
      ),
      bumpSyncVersion("inventory", "admin"),
    ]);
    return result;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ServiceError("CATEGORY_EXISTS", "Nama kategori sudah ada.", {
        status: 409,
        fieldErrors: { name: ["Nama kategori sudah digunakan."] },
      });
    }
    throw error;
  }
}

export async function deleteCategory(actorId: string, id: string) {
  await db.$transaction(async (tx) => {
    const existing = await tx.category.findUnique({
      where: { id },
      include: { _count: { select: { items: true } } },
    });
    if (!existing) {
      throw new ServiceError(
        "CATEGORY_NOT_FOUND",
        "Kategori tidak ditemukan.",
        {
          status: 404,
        },
      );
    }
    if (existing._count.items > 0) {
      throw new ServiceError(
        "CATEGORY_IN_USE",
        "Kategori tidak dapat dihapus karena masih memiliki barang terkait.",
        { status: 409 },
      );
    }

    await tx.category.delete({ where: { id } });
    await recordAuditLog(tx, {
      actorId,
      action: "CATEGORY_DELETED",
      entity: "Category",
      entityId: id,
      meta: { name: existing.name },
    });
  });
  await Promise.all([
    invalidateCache(
      CACHE_KEYS.categoriesList,
      CACHE_KEYS.bookableItems,
      CACHE_KEYS.managementItems,
    ),
    bumpSyncVersion("inventory", "admin"),
  ]);
}
