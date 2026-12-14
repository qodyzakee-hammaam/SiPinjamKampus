import { describe, expect, it } from "vitest";
import type { Role } from "@/generated/prisma/enums";
import {
  AuthorizationError,
  canAccessSection,
  checkRoleAccess,
  getAllowedSections,
  getSectionGroups,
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

  it("groups navigation by role", () => {
    expect(getSectionGroups("BORROWER").map((group) => group.title)).toEqual([
      "Peminjam",
    ]);
    expect(getSectionGroups("OFFICER").map((group) => group.title)).toEqual([
      "Peminjam",
      "Petugas",
    ]);
    expect(getSectionGroups("APPROVER").map((group) => group.title)).toEqual([
      "Peminjam",
      "Penyetuju",
    ]);
    expect(getSectionGroups("ADMIN").map((group) => group.title)).toEqual([
      "Peminjam",
      "Petugas",
      "Penyetuju",
      "Admin",
    ]);
    expect(
      getSectionGroups("ADMIN").flatMap((group) => group.sections),
    ).toHaveLength(sections.length);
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
