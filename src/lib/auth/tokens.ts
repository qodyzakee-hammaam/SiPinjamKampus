import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Role } from "@/generated/prisma/enums";
import {
  getAccessTokenMaxAgeSeconds,
  getRefreshTokenMaxAgeSeconds,
} from "@/lib/auth/limits";
import { db } from "@/lib/db";

/**
 * Brief tolerance for parallel requests from the same browser firing within
 * the same moment an access token expires and rotates. Reuse outside this
 * window (or after logout) triggers full token-family revocation.
 */
export const CONCURRENT_ROTATION_GRACE_MS = 10_000;

export interface IssuedTokenPair {
  accessTokenExpiresAt: number;
  refreshToken: string;
  refreshTokenExpiresAt: number;
  refreshTokenFamilyId: string;
  refreshTokenId: string;
}

export type RefreshRotationResult =
  | {
      ok: true;
      user: { id: string; name: string; email: string; role: Role };
      accessTokenExpiresAt: number;
      refreshToken: string;
      refreshTokenExpiresAt: number;
      refreshTokenFamilyId: string;
      rotated: boolean;
    }
  | {
      ok: false;
      reason: "INVALID" | "EXPIRED" | "TOKEN_REUSED" | "USER_INACTIVE";
    };

export function hashRefreshToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

function generateRawRefreshToken(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * Issues a new short-lived access token expiry and persists a hashed
 * opaque refresh token for the user's login session.
 */
export async function issueTokenPair(
  userId: string,
  now = new Date(),
): Promise<IssuedTokenPair> {
  const accessMs = getAccessTokenMaxAgeSeconds() * 1000;
  const refreshMs = getRefreshTokenMaxAgeSeconds() * 1000;

  const rawToken = generateRawRefreshToken();
  const familyId = randomUUID();
  const refreshExpiresDate = new Date(now.getTime() + refreshMs);
  const accessTokenExpiresAt = Math.min(
    now.getTime() + accessMs,
    refreshExpiresDate.getTime(),
  );

  const created = await db.refreshToken.create({
    data: {
      userId,
      familyId,
      tokenHash: hashRefreshToken(rawToken),
      expiresAt: refreshExpiresDate,
    },
    select: { id: true },
  });

  return {
    accessTokenExpiresAt,
    refreshToken: rawToken,
    refreshTokenExpiresAt: refreshExpiresDate.getTime(),
    refreshTokenFamilyId: familyId,
    refreshTokenId: created.id,
  };
}

/**
 * Validates and rotates an opaque refresh token when the short-lived access
 * token expires. Preserves the session's original hard `expiresAt` ceiling and
 * revokes the entire token family if a previously rotated/revoked token is
 * replayed outside the brief concurrent-request grace window.
 */
export async function rotateRefreshToken(
  rawToken: string,
  now = new Date(),
): Promise<RefreshRotationResult> {
  if (!rawToken) return { ok: false, reason: "INVALID" };

  const tokenHash = hashRefreshToken(rawToken);
  const accessMs = getAccessTokenMaxAgeSeconds() * 1000;

  return db.$transaction(async (tx) => {
    const record = await tx.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isActive: true,
          },
        },
      },
    });

    if (!record) {
      return { ok: false, reason: "INVALID" };
    }

    if (!record.user.isActive) {
      await tx.refreshToken.updateMany({
        where: { familyId: record.familyId, revokedAt: null },
        data: { revokedAt: now },
      });
      return { ok: false, reason: "USER_INACTIVE" };
    }

    if (record.expiresAt.getTime() <= now.getTime()) {
      if (!record.revokedAt) {
        await tx.refreshToken.update({
          where: { id: record.id },
          data: { revokedAt: now },
        });
      }
      return { ok: false, reason: "EXPIRED" };
    }

    if (record.revokedAt) {
      const elapsedSinceRevoke = now.getTime() - record.revokedAt.getTime();
      if (
        record.replacedById &&
        elapsedSinceRevoke >= 0 &&
        elapsedSinceRevoke < CONCURRENT_ROTATION_GRACE_MS
      ) {
        // Concurrent request from the same browser right after rotation:
        // let it complete without revoking the freshly rotated family.
        return {
          ok: true,
          user: {
            id: record.user.id,
            name: record.user.name,
            email: record.user.email,
            role: record.user.role,
          },
          accessTokenExpiresAt: Math.min(
            now.getTime() + accessMs,
            record.expiresAt.getTime(),
          ),
          refreshToken: rawToken,
          refreshTokenExpiresAt: record.expiresAt.getTime(),
          refreshTokenFamilyId: record.familyId,
          rotated: false,
        };
      }

      // Token reuse detected: revoke the entire session family immediately.
      await tx.refreshToken.updateMany({
        where: { familyId: record.familyId, revokedAt: null },
        data: { revokedAt: now },
      });
      return { ok: false, reason: "TOKEN_REUSED" };
    }

    const nextRawToken = generateRawRefreshToken();
    const nextRecord = await tx.refreshToken.create({
      data: {
        userId: record.userId,
        familyId: record.familyId,
        tokenHash: hashRefreshToken(nextRawToken),
        // Preserve the original hard login ceiling from `.env.local`.
        expiresAt: record.expiresAt,
      },
      select: { id: true },
    });

    await tx.refreshToken.update({
      where: { id: record.id },
      data: {
        revokedAt: now,
        replacedById: nextRecord.id,
      },
    });

    return {
      ok: true,
      user: {
        id: record.user.id,
        name: record.user.name,
        email: record.user.email,
        role: record.user.role,
      },
      accessTokenExpiresAt: Math.min(
        now.getTime() + accessMs,
        record.expiresAt.getTime(),
      ),
      refreshToken: nextRawToken,
      refreshTokenExpiresAt: record.expiresAt.getTime(),
      refreshTokenFamilyId: record.familyId,
      rotated: true,
    };
  });
}

/**
 * Revokes the entire token family associated with a refresh token (used on logout).
 */
export async function revokeRefreshToken(
  rawToken: string | undefined,
  now = new Date(),
): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hashRefreshToken(rawToken);
  const existing = await db.refreshToken.findUnique({
    where: { tokenHash },
    select: { familyId: true },
  });
  if (!existing) return;

  await db.refreshToken.updateMany({
    where: { familyId: existing.familyId, revokedAt: null },
    data: { revokedAt: now },
  });
}

/**
 * Revokes every active refresh token for a user (used on deactivation or password reset).
 */
export async function revokeAllUserRefreshTokens(
  userId: string,
  now = new Date(),
): Promise<number> {
  const result = await db.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: now },
  });
  return result.count;
}

/**
 * Removes expired or long-revoked refresh token rows during scheduled cleanup.
 */
export async function pruneExpiredRefreshTokens(
  now = new Date(),
): Promise<number> {
  const revokedCutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const result = await db.refreshToken.deleteMany({
    where: {
      OR: [{ expiresAt: { lt: now } }, { revokedAt: { lt: revokedCutoff } }],
    },
  });
  return result.count;
}
