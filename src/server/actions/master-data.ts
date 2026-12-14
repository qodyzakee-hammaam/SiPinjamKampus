"use server";

import { revalidatePath } from "next/cache";
import type { ItemStatus } from "@/generated/prisma/enums";
import { requireApiRole } from "@/lib/auth/session";
import { pruneAuditLogs } from "@/server/services/audit-service";
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "@/server/services/category-service";
import {
  type ActionResult,
  toServiceErrorShape,
} from "@/server/services/errors";
import {
  adjustUnavailableStock,
  createItem,
  deleteOrDeactivateItem,
  toggleItemStatus,
  updateItem,
} from "@/server/services/item-service";
import {
  createUser,
  toggleUserActive,
  updateUser,
} from "@/server/services/user-service";

function revalidateMasterPaths() {
  revalidatePath("/barang");
  revalidatePath("/admin");
  revalidatePath("/katalog");
}

export async function createCategoryAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireApiRole("ADMIN");
    const created = await createCategory(actor.id, input);
    revalidateMasterPaths();
    return { ok: true, data: { id: created.id } };
  } catch (error) {
    return { ok: false, error: toServiceErrorShape(error) };
  }
}

export async function updateCategoryAction(
  id: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireApiRole("ADMIN");
    const updated = await updateCategory(actor.id, id, input);
    revalidateMasterPaths();
    return { ok: true, data: { id: updated.id } };
  } catch (error) {
    return { ok: false, error: toServiceErrorShape(error) };
  }
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  try {
    const actor = await requireApiRole("ADMIN");
    await deleteCategory(actor.id, id);
    revalidateMasterPaths();
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: toServiceErrorShape(error) };
  }
}

export async function createItemAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireApiRole("OFFICER", "ADMIN");
    const created = await createItem(actor.id, input);
    revalidateMasterPaths();
    return { ok: true, data: { id: created.id } };
  } catch (error) {
    return { ok: false, error: toServiceErrorShape(error) };
  }
}

export async function updateItemAction(
  id: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireApiRole("OFFICER", "ADMIN");
    const updated = await updateItem(actor.id, id, input);
    revalidateMasterPaths();
    return { ok: true, data: { id: updated.id } };
  } catch (error) {
    return { ok: false, error: toServiceErrorShape(error) };
  }
}

export async function adjustUnavailableStockAction(
  id: string,
  input: unknown,
): Promise<ActionResult<{ unavailableStock: number }>> {
  try {
    const actor = await requireApiRole("OFFICER", "ADMIN");
    const updated = await adjustUnavailableStock(actor.id, id, input);
    revalidateMasterPaths();
    return { ok: true, data: { unavailableStock: updated.unavailableStock } };
  } catch (error) {
    return { ok: false, error: toServiceErrorShape(error) };
  }
}

export async function toggleItemStatusAction(
  id: string,
  status: ItemStatus,
): Promise<ActionResult<{ status: ItemStatus }>> {
  try {
    const actor = await requireApiRole("OFFICER", "ADMIN");
    const updated = await toggleItemStatus(actor.id, id, status);
    revalidateMasterPaths();
    return { ok: true, data: { status: updated.status } };
  } catch (error) {
    return { ok: false, error: toServiceErrorShape(error) };
  }
}

export async function deleteOrDeactivateItemAction(
  id: string,
): Promise<ActionResult<{ deactivated: boolean }>> {
  try {
    const actor = await requireApiRole("OFFICER", "ADMIN");
    const result = await deleteOrDeactivateItem(actor.id, id);
    revalidateMasterPaths();
    return { ok: true, data: { deactivated: result.deactivated } };
  } catch (error) {
    return { ok: false, error: toServiceErrorShape(error) };
  }
}

export async function createUserAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireApiRole("ADMIN");
    const created = await createUser(actor.id, input);
    revalidatePath("/admin");
    return { ok: true, data: { id: created.id } };
  } catch (error) {
    return { ok: false, error: toServiceErrorShape(error) };
  }
}

export async function updateUserAction(
  id: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireApiRole("ADMIN");
    const updated = await updateUser(actor.id, id, input);
    revalidatePath("/admin");
    return { ok: true, data: { id: updated.id } };
  } catch (error) {
    return { ok: false, error: toServiceErrorShape(error) };
  }
}

export async function toggleUserActiveAction(
  id: string,
  isActive: boolean,
): Promise<ActionResult<{ isActive: boolean }>> {
  try {
    const actor = await requireApiRole("ADMIN");
    const updated = await toggleUserActive(actor.id, id, isActive);
    revalidatePath("/admin");
    return { ok: true, data: { isActive: updated.isActive } };
  } catch (error) {
    return { ok: false, error: toServiceErrorShape(error) };
  }
}

export async function pruneAuditLogsAction(
  input: unknown,
): Promise<ActionResult<{ deletedCount: number }>> {
  try {
    const actor = await requireApiRole("ADMIN");
    const result = await pruneAuditLogs(actor.id, input);
    revalidatePath("/admin");
    return { ok: true, data: result };
  } catch (error) {
    return { ok: false, error: toServiceErrorShape(error) };
  }
}
