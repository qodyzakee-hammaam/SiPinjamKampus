import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { sanitizeFilename, verifyFileSignature } from "@/lib/storage/config";
import {
  listCategories,
  createCategory,
  deleteCategory,
  updateCategory,
} from "@/server/services/category-service";
import { listRecentAuditLogs } from "@/server/services/audit-service";
import { ServiceError, toServiceErrorShape } from "@/server/services/errors";
import {
  listItemsForManagement,
  toggleItemStatus,
  adjustUnavailableStock,
  createItem,
  deleteOrDeactivateItem,
  updateItem,
} from "@/server/services/item-service";
import {
  listUsers,
  createUser,
  toggleUserActive,
  updateUser,
} from "@/server/services/user-service";

const createdItemIds: string[] = [];
const createdCategoryIds: string[] = [];
const createdUserIds: string[] = [];
const createdLoanIds: string[] = [];

afterAll(async () => {
  if (createdLoanIds.length > 0) {
    await db.loan.deleteMany({ where: { id: { in: createdLoanIds } } });
  }
  if (createdItemIds.length > 0) {
    await db.item.deleteMany({ where: { id: { in: createdItemIds } } });
  }
  if (createdCategoryIds.length > 0) {
    await db.category.deleteMany({ where: { id: { in: createdCategoryIds } } });
  }
  if (createdUserIds.length > 0) {
    await db.user.deleteMany({ where: { id: { in: createdUserIds } } });
  }
  await db.$disconnect();
});

describe("storage file validation helpers", () => {
  it("sanitizes path traversal and verifies file signatures", () => {
    expect(sanitizeFilename("../../etc/passwd?.png")).toBe("passwd-.png");

    const pngHeader = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    const pdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
    const fakeHeader = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x00]);

    expect(verifyFileSignature(pngHeader, "image/png")).toBe(true);
    expect(verifyFileSignature(pdfHeader, "application/pdf")).toBe(true);
    expect(verifyFileSignature(fakeHeader, "image/png")).toBe(false);
  });
});

describe("category master data service", () => {
  it("creates, updates, prevents deleting in-use category, and writes audit logs", async () => {
    const admin = await db.user.findUniqueOrThrow({
      where: { email: "admin@paramadina.ac.id" },
    });
    const suffix = Date.now();

    const category = await createCategory(admin.id, {
      name: `Kategori Uji ${suffix}`,
      maxDurationDays: 4,
      maxQuantity: 7,
      requiresApproval: true,
      requiresDocument: false,
    });
    createdCategoryIds.push(category.id);

    const updated = await updateCategory(admin.id, category.id, {
      name: `Kategori Uji Edit ${suffix}`,
      maxDurationDays: 5,
      maxQuantity: 10,
      requiresApproval: false,
      requiresDocument: true,
    });
    expect(updated.maxDurationDays).toBe(5);
    expect(updated.requiresDocument).toBe(true);

    const item = await createItem(admin.id, {
      name: `Barang Uji ${suffix}`,
      categoryId: category.id,
      totalStock: 5,
      unavailableStock: 0,
      status: "ACTIVE",
    });
    createdItemIds.push(item.id);

    await expect(deleteCategory(admin.id, category.id)).rejects.toThrowError(
      ServiceError,
    );

    await deleteOrDeactivateItem(admin.id, item.id);
    await deleteCategory(admin.id, category.id);

    const logs = await db.auditLog.findMany({
      where: { entity: "Category", entityId: category.id },
      orderBy: { createdAt: "asc" },
    });
    expect(logs.map((l) => l.action)).toEqual([
      "CATEGORY_CREATED",
      "CATEGORY_UPDATED",
      "CATEGORY_DELETED",
    ]);
  });
});

describe("item master data and stock adjustment service", () => {
  it("validates stock bounds, audits adjustments, and deactivates items with loan history", async () => {
    const officer = await db.user.findUniqueOrThrow({
      where: { email: "petugas@paramadina.ac.id" },
    });
    const borrower = await db.user.findUniqueOrThrow({
      where: { email: "peminjam1@paramadina.ac.id" },
    });
    const category = await db.category.findUniqueOrThrow({
      where: { name: "Peralatan Umum" },
    });
    const suffix = Date.now();

    await expect(
      createItem(officer.id, {
        name: `Stok Salah ${suffix}`,
        categoryId: category.id,
        totalStock: 2,
        unavailableStock: 3,
        status: "ACTIVE",
      }),
    ).rejects.toThrowError(ServiceError);

    const item = await createItem(officer.id, {
      name: `Proyektor Cadangan ${suffix}`,
      categoryId: category.id,
      totalStock: 4,
      unavailableStock: 0,
      location: "Gudang A",
      status: "ACTIVE",
    });
    createdItemIds.push(item.id);

    await expect(
      updateItem(officer.id, item.id, {
        name: item.name,
        categoryId: category.id,
        totalStock: 4,
        unavailableStock: 1,
      }),
    ).rejects.toThrow(/penyesuaian/i);
    const updated = await updateItem(officer.id, item.id, {
      name: `Proyektor Cadangan v2 ${suffix}`,
      categoryId: category.id,
      totalStock: 5,
      unavailableStock: 0,
      location: "Gudang B",
      status: "ACTIVE",
    });
    expect(updated.totalStock).toBe(5);

    const adjusted = await adjustUnavailableStock(officer.id, item.id, {
      unavailableStock: 2,
      reason: "Dua unit perlu kalibrasi lensa",
    });
    expect(adjusted.unavailableStock).toBe(2);

    const loan = await db.loan.create({
      data: {
        code: `PJM-TEST-${suffix}`,
        borrowerId: borrower.id,
        purpose: "Uji riwayat barang",
        pickupAt: new Date(Date.now() + 86_400_000),
        dueAt: new Date(Date.now() + 172_800_000),
        status: "RETURNED",
        items: { create: [{ itemId: item.id, quantity: 1 }] },
      },
    });
    createdLoanIds.push(loan.id);

    const deletionResult = await deleteOrDeactivateItem(officer.id, item.id);
    expect(deletionResult.deactivated).toBe(true);
    expect(deletionResult.item?.status).toBe("INACTIVE");

    const logs = await db.auditLog.findMany({
      where: { entity: "Item", entityId: item.id },
      orderBy: { createdAt: "asc" },
    });
    expect(logs.map((l) => l.action)).toEqual([
      "ITEM_CREATED",
      "ITEM_UPDATED",
      "ITEM_STOCK_ADJUSTED",
      "ITEM_DEACTIVATED",
    ]);
  });
});

describe("user management service", () => {
  it("creates, updates, enforces safeguards, and audits users without storing secrets", async () => {
    const admin = await db.user.findUniqueOrThrow({
      where: { email: "admin@paramadina.ac.id" },
    });
    const suffix = Date.now();
    const email = `penguji-${suffix}@paramadina.ac.id`;

    const created = await createUser(admin.id, {
      name: "Penguji Baru",
      email,
      password: "password-aman-1234",
      identityNo: "20260001",
      organization: "BEM Kampus",
      role: "BORROWER",
      isActive: true,
    });
    createdUserIds.push(created.id);
    expect(created.email).toBe(email);

    const updated = await updateUser(admin.id, created.id, {
      name: "Penguji Terbarui",
      email,
      identityNo: "20260002",
      organization: "Himpunan",
      role: "APPROVER",
      isActive: true,
    });
    expect(updated.role).toBe("APPROVER");

    const deactivated = await toggleUserActive(admin.id, created.id, false);
    expect(deactivated.isActive).toBe(false);

    await expect(
      toggleUserActive(admin.id, admin.id, false),
    ).rejects.toThrowError(ServiceError);

    const logs = await db.auditLog.findMany({
      where: { entity: "User", entityId: created.id },
      orderBy: { createdAt: "asc" },
    });
    expect(logs.map((l) => l.action)).toEqual([
      "USER_CREATED",
      "USER_UPDATED",
      "USER_STATUS_CHANGED",
    ]);
    for (const log of logs) {
      expect(JSON.stringify(log.meta)).not.toContain("passwordHash");
    }
  });
});

it("rejects duplicate categories and missing records without changing existing data", async () => {
  const rules = { maxDurationDays: 3, maxQuantity: 5 };
  const first = await createCategory("test", {
    ...rules,
    name: `Kategori ${crypto.randomUUID()}`,
  });
  createdCategoryIds.push(first.id);
  const second = await createCategory("test", {
    ...rules,
    name: `Kategori ${crypto.randomUUID()}`,
  });
  createdCategoryIds.push(second.id);
  expect((await listCategories()).map(({ id }) => id)).toContain(second.id);
  await expect(createCategory("test", first)).rejects.toMatchObject({
    code: "CATEGORY_EXISTS",
  });
  await expect(updateCategory("test", second.id, first)).rejects.toMatchObject({
    code: "CATEGORY_EXISTS",
  });
  await expect(updateCategory("test", "missing", first)).rejects.toMatchObject({
    status: 404,
  });
  await expect(deleteCategory("test", "missing")).rejects.toMatchObject({
    status: 404,
  });
});
it("keeps inventory status and audit consistent and rejects invalid stock", async () => {
  const category = await db.category.findUniqueOrThrow({
    where: { name: "Peralatan Umum" },
  });
  const input = {
    name: "Barang uji status",
    categoryId: category.id,
    totalStock: 1,
  };
  const item = await createItem("test", input);
  createdItemIds.push(item.id);
  await toggleItemStatus("test", item.id, "INACTIVE");
  expect(
    (await listItemsForManagement()).find((i) => i.id === item.id)?.status,
  ).toBe("INACTIVE");
  expect(await listRecentAuditLogs()).toContainEqual(
    expect.objectContaining({
      entityId: item.id,
      action: "ITEM_STATUS_CHANGED",
    }),
  );
  await expect(
    adjustUnavailableStock("test", item.id, {
      unavailableStock: 2,
      reason: "Dalam perbaikan",
    }),
  ).rejects.toMatchObject({ code: "INVALID_STOCK" });
  await expect(
    createItem("test", { ...input, categoryId: "missing" }),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    updateItem("test", item.id, { ...input, categoryId: "missing" }),
  ).rejects.toMatchObject({ status: 404 });
  await expect(updateItem("test", "missing", input)).rejects.toMatchObject({
    status: 404,
  });
  await expect(
    toggleItemStatus("test", "missing", "ACTIVE"),
  ).rejects.toMatchObject({ status: 404 });
  await expect(deleteOrDeactivateItem("test", "missing")).rejects.toMatchObject(
    { status: 404 },
  );
});
it("preserves unique accounts and the last active administrator", async () => {
  const accounts = await listUsers();
  const admin = accounts.find((u) => u.email === "admin@paramadina.ac.id")!;
  const borrower = accounts.find(
    (u) => u.email === "peminjam1@paramadina.ac.id",
  )!;
  const input = {
    name: admin.name,
    email: admin.email,
    role: "BORROWER",
    isActive: true,
  };
  expect(admin).not.toHaveProperty("passwordHash");
  await expect(updateUser(admin.id, admin.id, input)).rejects.toMatchObject({
    code: "LAST_ADMIN",
  });
  await expect(
    updateUser(admin.id, admin.id, { ...input, isActive: false }),
  ).rejects.toMatchObject({ code: "SELF_DEACTIVATE" });
  await expect(updateUser(admin.id, borrower.id, input)).rejects.toMatchObject({
    code: "EMAIL_EXISTS",
  });
  await expect(
    createUser(admin.id, { ...input, password: "duplicate-test" }),
  ).rejects.toMatchObject({ code: "EMAIL_EXISTS" });
  await expect(updateUser(admin.id, "missing", input)).rejects.toMatchObject({
    status: 404,
  });
  await expect(
    toggleUserActive(admin.id, "missing", false),
  ).rejects.toMatchObject({ status: 404 });
});
it("maps validation errors to form fields without exposing database errors", async () => {
  const error = await createCategory("test", {}).catch(toServiceErrorShape);
  expect(error).toMatchObject({
    code: "VALIDATION_ERROR",
    fieldErrors: { name: expect.any(Array) },
  });
  expect(toServiceErrorShape(new Error("database details"))).toMatchObject({
    code: "INTERNAL_ERROR",
  });
});
