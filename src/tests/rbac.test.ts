import { describe, expect, it } from "vitest";
import type { Role } from "@/generated/prisma/enums";
import {
  AuthorizationError,
  canAccessSection,
  checkRoleAccess,
  getAllowedSections,
  isRoleAllowed,
  sections,
} from "@/lib/auth/rbac";

describe("campus navigation permissions", () => {
  const common = ["katalog", "pengajuan", "peminjaman-saya"];
  const expected: Record<Role, string[]> = {
    BORROWER: common,
    OFFICER: [...common, "dashboard", "petugas", "barang"],
    APPROVER: [...common, "dashboard", "persetujuan"],
    ADMIN: [
      ...common,
      "dashboard",
      "persetujuan",
      "petugas",
      "barang",
      "admin",
    ],
  };

  for (const [role, routes] of Object.entries(expected)) {
    const typedRole = role as Role;

    it(`grants ${role} exactly its allowed sections`, () => {
      const allowed = getAllowedSections(typedRole).map((s) => s.path);
      expect(allowed.sort()).toEqual([...routes].sort());
    });

    it(`evaluates canAccessSection accurately for ${role}`, () => {
      for (const section of sections) {
        expect(canAccessSection(typedRole, section.path)).toBe(
          routes.includes(section.path),
        );
      }
      expect(canAccessSection(typedRole, "tidak-ada")).toBe(false);
    });
  }
});

describe("role access guard", () => {
  it("allows empty role constraint for any authenticated user", () => {
    expect(isRoleAllowed("BORROWER", [])).toBe(true);
    expect(
      checkRoleAccess({ id: "u1", role: "BORROWER" as const }, []),
    ).toEqual({ id: "u1", role: "BORROWER" });
  });

  it("throws 401 when user session is missing", () => {
    expect(() => checkRoleAccess(null, ["ADMIN"])).toThrowError(
      AuthorizationError,
    );
    try {
      checkRoleAccess(undefined, []);
    } catch (error) {
      expect(error).toBeInstanceOf(AuthorizationError);
      expect((error as AuthorizationError).status).toBe(401);
    }
  });

  it("throws 403 when user role is insufficient", () => {
    try {
      checkRoleAccess({ id: "u1", role: "BORROWER" as const }, [
        "OFFICER",
        "ADMIN",
      ]);
      expect.unreachable("Should have thrown AuthorizationError");
    } catch (error) {
      expect(error).toBeInstanceOf(AuthorizationError);
      expect((error as AuthorizationError).status).toBe(403);
    }
  });
});
