import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

interface StoredRefreshRow {
  id: string;
  userId: string;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedById: string | null;
}

const { store, mockUser, mockDb } = vi.hoisted(() => {
  const store = new Map<string, StoredRefreshRow>();
  let seq = 0;

  const mockUser = {
    id: "usr-1",
    name: "Admin Kampus",
    email: "admin@paramadina.ac.id",
    role: "ADMIN" as const,
    isActive: true,
  };

  const refreshTokenRepo = {
    async create({
      data,
    }: {
      data: {
        userId: string;
        familyId: string;
        tokenHash: string;
        expiresAt: Date;
      };
    }) {
      const id = `rt-${++seq}`;
      const row: StoredRefreshRow = {
        id,
        userId: data.userId,
        familyId: data.familyId,
        tokenHash: data.tokenHash,
        expiresAt: data.expiresAt,
        revokedAt: null,
        replacedById: null,
      };
      store.set(id, row);
      return { id };
    },
    async findUnique({
      where,
    }: {
      where: { tokenHash: string };
      include?: unknown;
      select?: unknown;
    }) {
      for (const row of store.values()) {
        if (row.tokenHash === where.tokenHash) {
          return { ...row, user: { ...mockUser } };
        }
      }
      return null;
    },
    async update({
      where,
      data,
    }: {
      where: { id: string };
      data: { revokedAt?: Date; replacedById?: string };
    }) {
      const row = store.get(where.id);
      if (!row) throw new Error("Not found");
      if (data.revokedAt !== undefined) row.revokedAt = data.revokedAt;
      if (data.replacedById !== undefined) row.replacedById = data.replacedById;
      return row;
    },
    async updateMany({
      where,
      data,
    }: {
      where: { familyId?: string; userId?: string; revokedAt?: null };
      data: { revokedAt: Date };
    }) {
      let count = 0;
      for (const row of store.values()) {
        if (where.familyId && row.familyId !== where.familyId) continue;
        if (where.userId && row.userId !== where.userId) continue;
        if (where.revokedAt === null && row.revokedAt !== null) continue;
        row.revokedAt = data.revokedAt;
        count++;
      }
      return { count };
    },
    async deleteMany() {
      return { count: 0 };
    },
  };

  const mockDb = {
    refreshToken: refreshTokenRepo,
    async $transaction<T>(
      fn: (tx: { refreshToken: typeof refreshTokenRepo }) => Promise<T>,
    ): Promise<T> {
      return fn({ refreshToken: refreshTokenRepo });
    },
  };

  return { store, mockUser, mockDb };
});

vi.mock("@/lib/db", () => ({ db: mockDb }));

import {
  CONCURRENT_ROTATION_GRACE_MS,
  hashRefreshToken,
  issueTokenPair,
  revokeAllUserRefreshTokens,
  revokeRefreshToken,
  rotateRefreshToken,
} from "@/lib/auth/tokens";

describe("Access Token + Rotating Refresh Token service", () => {
  beforeEach(() => {
    store.clear();
    mockUser.isActive = true;
    vi.stubEnv("ACCESS_TOKEN_MAX_AGE_SECONDS", "900"); // 15m
    vi.stubEnv("REFRESH_TOKEN_MAX_AGE_SECONDS", "3600"); // 1h
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("issues a token pair storing only the SHA-256 hash of the refresh token", async () => {
    const t0 = new Date("2026-12-17T10:00:00Z");
    const pair = await issueTokenPair("usr-1", t0);

    expect(pair.accessTokenExpiresAt).toBe(t0.getTime() + 900_000);
    expect(pair.refreshTokenExpiresAt).toBe(t0.getTime() + 3_600_000);

    const saved = store.get(pair.refreshTokenId);
    expect(saved).toBeDefined();
    expect(saved?.tokenHash).toBe(hashRefreshToken(pair.refreshToken));
    expect(saved?.tokenHash).not.toBe(pair.refreshToken);
    expect(saved?.revokedAt).toBeNull();
  });

  it("rotates refresh tokens atomically and preserves the hard login expiry ceiling", async () => {
    const t0 = new Date("2026-12-17T10:00:00Z");
    const initial = await issueTokenPair("usr-1", t0);

    const t1 = new Date(t0.getTime() + 950_000); // after 15m access expiry
    const rotated = await rotateRefreshToken(initial.refreshToken, t1);

    expect(rotated.ok).toBe(true);
    if (!rotated.ok) return;
    expect(rotated.rotated).toBe(true);
    expect(rotated.refreshToken).not.toBe(initial.refreshToken);
    expect(rotated.refreshTokenFamilyId).toBe(initial.refreshTokenFamilyId);
    // Hard ceiling stays anchored to the initial login time + refresh max age
    expect(rotated.refreshTokenExpiresAt).toBe(initial.refreshTokenExpiresAt);
    expect(rotated.accessTokenExpiresAt).toBe(t1.getTime() + 900_000);

    const oldRow = store.get(initial.refreshTokenId);
    expect(oldRow?.revokedAt).toEqual(t1);
    expect(oldRow?.replacedById).toBeTruthy();
  });

  it("tolerates parallel requests within the grace window but revokes the family on late replay", async () => {
    const t0 = new Date("2026-12-17T10:00:00Z");
    const initial = await issueTokenPair("usr-1", t0);

    const t1 = new Date(t0.getTime() + 910_000);
    const first = await rotateRefreshToken(initial.refreshToken, t1);
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    // Parallel request 1 second later with the old token -> tolerated within grace window
    const tConcurrent = new Date(t1.getTime() + 1_000);
    const concurrent = await rotateRefreshToken(
      initial.refreshToken,
      tConcurrent,
    );
    expect(concurrent.ok).toBe(true);

    // Replay after grace window -> suspected token theft -> entire family revoked!
    const tReplay = new Date(t1.getTime() + CONCURRENT_ROTATION_GRACE_MS + 500);
    const replay = await rotateRefreshToken(initial.refreshToken, tReplay);
    expect(replay).toEqual({ ok: false, reason: "TOKEN_REUSED" });

    // Even the previously rotated valid token is now revoked!
    const followUp = await rotateRefreshToken(first.refreshToken, tReplay);
    expect(followUp).toEqual({ ok: false, reason: "TOKEN_REUSED" });
  });

  it("rejects expired refresh tokens, inactive users, and revoked logout sessions", async () => {
    const t0 = new Date("2026-12-17T10:00:00Z");
    const pair1 = await issueTokenPair("usr-1", t0);

    // Expired beyond hard 1h limit
    const expired = await rotateRefreshToken(
      pair1.refreshToken,
      new Date(t0.getTime() + 3_600_001),
    );
    expect(expired).toEqual({ ok: false, reason: "EXPIRED" });

    // Logout revokes the family immediately
    const pair2 = await issueTokenPair("usr-1", t0);
    await revokeRefreshToken(pair2.refreshToken, new Date(t0.getTime() + 1000));
    const afterLogout = await rotateRefreshToken(
      pair2.refreshToken,
      new Date(t0.getTime() + 2000),
    );
    expect(afterLogout).toEqual({ ok: false, reason: "TOKEN_REUSED" });

    // Inactive user revokes family and blocks rotation
    const pair3 = await issueTokenPair("usr-1", t0);
    mockUser.isActive = false;
    const inactive = await rotateRefreshToken(
      pair3.refreshToken,
      new Date(t0.getTime() + 2000),
    );
    expect(inactive).toEqual({ ok: false, reason: "USER_INACTIVE" });

    // Revoking all sessions for a user marks all active rows revoked
    mockUser.isActive = true;
    await issueTokenPair("usr-1", t0);
    await issueTokenPair("usr-1", t0);
    const count = await revokeAllUserRefreshTokens("usr-1", t0);
    expect(count).toBe(2);
  });
});
