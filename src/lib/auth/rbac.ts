import type { Role } from "@/generated/prisma/enums";

export const roleNames: Record<Role, string> = {
  BORROWER: "Peminjam",
  OFFICER: "Petugas",
  APPROVER: "Penyetuju",
  ADMIN: "Admin",
};

export type SectionGroup = "Peminjam" | "Petugas" | "Penyetuju" | "Admin";

export interface AppSection {
  path: string;
  title: string;
  group: SectionGroup;
  roles: readonly Role[];
}

const everyone: readonly Role[] = ["BORROWER", "OFFICER", "APPROVER", "ADMIN"];

export const sections: readonly AppSection[] = [
  {
    path: "katalog",
    title: "Katalog",
    group: "Peminjam",
    roles: everyone,
  },
  {
    path: "pengajuan",
    title: "Ajukan Pinjaman",
    group: "Peminjam",
    roles: everyone,
  },
  {
    path: "peminjaman-saya",
    title: "Peminjaman Saya",
    group: "Peminjam",
    roles: everyone,
  },
  {
    path: "dashboard",
    title: "Ringkasan Peminjaman",
    group: "Petugas",
    roles: ["OFFICER", "APPROVER", "ADMIN"],
  },
  {
    path: "persetujuan",
    title: "Persetujuan",
    group: "Penyetuju",
    roles: ["APPROVER", "ADMIN"],
  },
  {
    path: "petugas",
    title: "Serah Terima",
    group: "Petugas",
    roles: ["OFFICER", "ADMIN"],
  },
  {
    path: "barang",
    title: "Kelola Barang",
    group: "Petugas",
    roles: ["OFFICER", "ADMIN"],
  },
  {
    path: "admin",
    title: "Administrasi",
    group: "Admin",
    roles: ["ADMIN"],
  },
];

const groupOrder: SectionGroup[] = [
  "Peminjam",
  "Petugas",
  "Penyetuju",
  "Admin",
];

export interface SectionGroupMenu {
  title: string;
  sections: AppSection[];
}

/** Approvers see the operational summary with their approval queue. */
export function getSectionGroups(role: Role): SectionGroupMenu[] {
  const grouped = new Map<string, AppSection[]>();
  for (const section of getAllowedSections(role)) {
    const title =
      role === "APPROVER" && section.group === "Petugas"
        ? "Penyetuju"
        : section.group;
    grouped.set(title, [...(grouped.get(title) ?? []), section]);
  }
  return groupOrder
    .map((title) => ({ title, sections: grouped.get(title) ?? [] }))
    .filter((group) => group.sections.length > 0);
}

export function isRoleAllowed(
  role: Role,
  allowedRoles: readonly Role[],
): boolean {
  return allowedRoles.length === 0 || allowedRoles.includes(role);
}

export function getAllowedSections(role: Role): AppSection[] {
  return sections.filter((section) => section.roles.includes(role));
}

export function canAccessSection(role: Role, path: string): boolean {
  const section = sections.find((entry) => entry.path === path);
  return section ? section.roles.includes(role) : false;
}

export class AuthorizationError extends Error {
  readonly status: 401 | 403;
  readonly code: "UNAUTHORIZED" | "FORBIDDEN";

  constructor(status: 401 | 403, message: string) {
    super(message);
    this.name = "AuthorizationError";
    this.status = status;
    this.code = status === 401 ? "UNAUTHORIZED" : "FORBIDDEN";
  }
}

export function checkRoleAccess<T extends { role: Role }>(
  user: T | null | undefined,
  roles: readonly Role[],
): T {
  if (!user) {
    throw new AuthorizationError(
      401,
      "Sesi tidak ditemukan. Silakan masuk terlebih dahulu.",
    );
  }
  if (!isRoleAllowed(user.role, roles)) {
    throw new AuthorizationError(
      403,
      "Anda tidak memiliki izin untuk mengakses fitur ini.",
    );
  }
  return user;
}
