import type { LoanStatus } from "@/generated/prisma/enums";

export const loanLabels = {
  DRAFT: "Perlu revisi",
  PENDING: "Menunggu persetujuan",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  CHECKED_OUT: "Dipinjam",
  RETURNED: "Dikembalikan",
  OVERDUE: "Terlambat",
  CANCELLED: "Dibatalkan",
} satisfies Record<LoanStatus, string>;
