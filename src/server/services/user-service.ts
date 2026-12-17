import { hash } from "bcryptjs";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { bumpSyncVersion } from "@/lib/realtime-sync";
import {
  allowedEmailDomains,
  isAllowedEmailDomain,
} from "@/lib/auth/email-domain";
import {
  createUserSchema,
  registerSchema,
  updateUserSchema,
} from "@/lib/validators/user";
import { recordAuditLog } from "@/server/services/audit-service";
import { fromZodError, ServiceError } from "@/server/services/errors";

function checkAllowedDomain(email: string) {
  const domains = allowedEmailDomains();
  if (domains.length === 0 || isAllowedEmailDomain(email)) return;

  const label = domains.map((domain) => `@${domain}`).join(", ");
  throw new ServiceError("DOMAIN_NOT_ALLOWED", `Domain email harus ${label}.`, {
    status: 400,
    fieldErrors: {
      email: [`Gunakan email dengan domain ${label}.`],
    },
  });
}

const userPublicSelect = {
  id: true,
  name: true,
  email: true,
  identityNo: true,
  organization: true,
  role: true,
  isActive: true,
  createdAt: true,
} as const;

export async function listUsers() {
  return db.user.findMany({
    orderBy: [{ createdAt: "asc" }],
    select: userPublicSelect,
  });
}

export async function createUser(actorId: string | null, rawInput: unknown) {
  const parsed = createUserSchema.safeParse(rawInput);
  if (!parsed.success) throw fromZodError(parsed.error);

  checkAllowedDomain(parsed.data.email);
  const passwordHash = await hash(parsed.data.password, 12);

  try {
    const result = await db.$transaction(
      async (tx) => {
        const created = await tx.user.create({
          data: {
            name: parsed.data.name,
            email: parsed.data.email,
            passwordHash,
            identityNo: parsed.data.identityNo,
            organization: parsed.data.organization,
            role: parsed.data.role,
            isActive: parsed.data.isActive,
          },
          select: userPublicSelect,
        });

        await recordAuditLog(tx, {
          actorId,
          action: "USER_CREATED",
          entity: "User",
          entityId: created.id,
          meta: {
            email: created.email,
            role: created.role,
            isActive: created.isActive,
          },
        });

        return created;
      },
      {
        // Neon suspends idle computes; the default 5s transaction budget is too tight for the wake-up.
        maxWait: 10_000,
        timeout: 15_000,
      },
    );
    await bumpSyncVersion("admin");
    return result;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ServiceError("EMAIL_EXISTS", "Email sudah terdaftar.", {
        status: 409,
        fieldErrors: { email: ["Email ini sudah digunakan akun lain."] },
      });
    }
    throw error;
  }
}

export async function registerUser(rawInput: unknown) {
  const parsed = registerSchema.safeParse(rawInput);
  if (!parsed.success) throw fromZodError(parsed.error);

  return createUser(null, {
    name: parsed.data.name,
    email: parsed.data.email,
    password: parsed.data.password,
    role: "BORROWER",
    isActive: true,
  });
}

export async function updateUser(
  actorId: string,
  id: string,
  rawInput: unknown,
) {
  const parsed = updateUserSchema.safeParse(rawInput);
  if (!parsed.success) throw fromZodError(parsed.error);

  checkAllowedDomain(parsed.data.email);
  const nextPasswordHash = parsed.data.password
    ? await hash(parsed.data.password, 12)
    : undefined;

  try {
    const result = await db.$transaction(
      async (tx) => {
        const existing = await tx.user.findUnique({ where: { id } });
        if (!existing) {
          throw new ServiceError(
            "USER_NOT_FOUND",
            "Pengguna tidak ditemukan.",
            {
              status: 404,
            },
          );
        }

        if (actorId === id && !parsed.data.isActive) {
          throw new ServiceError(
            "SELF_DEACTIVATE",
            "Anda tidak dapat menonaktifkan akun Anda sendiri.",
            { status: 400 },
          );
        }

        if (
          existing.role === "ADMIN" &&
          existing.isActive &&
          (parsed.data.role !== "ADMIN" || !parsed.data.isActive)
        ) {
          const activeAdmins = await tx.user.count({
            where: { role: "ADMIN", isActive: true },
          });
          if (activeAdmins <= 1) {
            throw new ServiceError(
              "LAST_ADMIN",
              "Minimal harus ada satu Admin aktif di sistem.",
              { status: 400 },
            );
          }
        }

        const updated = await tx.user.update({
          where: { id },
          data: {
            name: parsed.data.name,
            email: parsed.data.email,
            identityNo: parsed.data.identityNo,
            organization: parsed.data.organization,
            role: parsed.data.role,
            isActive: parsed.data.isActive,
            ...(nextPasswordHash ? { passwordHash: nextPasswordHash } : {}),
          },
          select: userPublicSelect,
        });

        if (!updated.isActive || nextPasswordHash) {
          await tx.refreshToken.updateMany({
            where: { userId: id, revokedAt: null },
            data: { revokedAt: new Date() },
          });
        }

        await recordAuditLog(tx, {
          actorId,
          action: "USER_UPDATED",
          entity: "User",
          entityId: updated.id,
          meta: {
            before: {
              name: existing.name,
              email: existing.email,
              role: existing.role,
              isActive: existing.isActive,
            },
            after: {
              name: updated.name,
              email: updated.email,
              role: updated.role,
              isActive: updated.isActive,
            },
            passwordReset: Boolean(nextPasswordHash),
          },
        });

        return updated;
      },
      { isolationLevel: "Serializable" },
    );
    await bumpSyncVersion("admin");
    return result;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ServiceError("EMAIL_EXISTS", "Email sudah terdaftar.", {
        status: 409,
        fieldErrors: { email: ["Email ini sudah digunakan akun lain."] },
      });
    }
    throw error;
  }
}

export async function toggleUserActive(
  actorId: string,
  id: string,
  isActive: boolean,
) {
  if (typeof isActive !== "boolean")
    throw new ServiceError("INVALID_STATUS", "Status pengguna tidak valid.");
  const result = await db.$transaction(
    async (tx) => {
      const existing = await tx.user.findUnique({ where: { id } });
      if (!existing) {
        throw new ServiceError("USER_NOT_FOUND", "Pengguna tidak ditemukan.", {
          status: 404,
        });
      }
      if (actorId === id && !isActive) {
        throw new ServiceError(
          "SELF_DEACTIVATE",
          "Anda tidak dapat menonaktifkan akun Anda sendiri.",
          { status: 400 },
        );
      }
      if (existing.role === "ADMIN" && existing.isActive && !isActive) {
        const activeAdmins = await tx.user.count({
          where: { role: "ADMIN", isActive: true },
        });
        if (activeAdmins <= 1) {
          throw new ServiceError(
            "LAST_ADMIN",
            "Minimal harus ada satu Admin aktif di sistem.",
            { status: 400 },
          );
        }
      }

      const updated = await tx.user.update({
        where: { id },
        data: { isActive },
        select: userPublicSelect,
      });

      if (!isActive) {
        await tx.refreshToken.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      await recordAuditLog(tx, {
        actorId,
        action: "USER_STATUS_CHANGED",
        entity: "User",
        entityId: updated.id,
        meta: {
          email: updated.email,
          previousActive: existing.isActive,
          newActive: updated.isActive,
        },
      });

      return updated;
    },
    { isolationLevel: "Serializable" },
  );
  await bumpSyncVersion("admin");
  return result;
}
