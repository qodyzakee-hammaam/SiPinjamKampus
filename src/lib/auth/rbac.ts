import type { Role } from "@/generated/prisma/enums";

export const roleNames: Record<Role, string> = {
  BORROWER: "Peminjam",
  OFFICER: "Petugas",
  APPROVER: "Penyetuju",
  ADMIN: "Admin",
};

export interface AppSection {
  path: string;
  title: string;
  roles: readonly Role[];
}

const everyone: readonly Role[] = ["BORROWER", "OFFICER", "APPROVER", "ADMIN"];

export const sections: readonly AppSection[] = [
  { path: "katalog", title: "Katalog", roles: everyone },
  { path: "pengajuan", title: "Ajukan Pinjaman", roles: everyone },
  { path: "peminjaman-saya", title: "Peminjaman Saya", roles: everyone },
  {
    path: "dashboard",
    title: "Ringkasan Peminjaman",
    roles: ["OFFICER", "APPROVER", "ADMIN"],
  },
  {
    path: "persetujuan",
    title: "Persetujuan",
    roles: ["APPROVER", "ADMIN"],
  },
  { path: "petugas", title: "Serah Terima", roles: ["OFFICER", "ADMIN"] },
  { path: "barang", title: "Kelola Barang", roles: ["OFFICER", "ADMIN"] },
  { path: "admin", title: "Administrasi", roles: ["ADMIN"] },
];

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
