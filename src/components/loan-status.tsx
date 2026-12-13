import type {LoanStatus} from "@/generated/prisma/enums";
export const loanLabels = {
  DRAFT:"Perlu revisi",PENDING:"Menunggu persetujuan",APPROVED:"Disetujui",REJECTED:"Ditolak",CHECKED_OUT:"Dipinjam",RETURNED:"Dikembalikan",OVERDUE:"Terlambat",CANCELLED:"Dibatalkan",
} satisfies Record<LoanStatus,string>;
import { effectiveStatus } from "@/server/services/dashboard";

export function LoanBadge({loan}:{loan:{status:LoanStatus;dueAt:Date}}) {
  const status = effectiveStatus(loan,new Date());
  const color = {DRAFT:"bg-slate-100",PENDING:"bg-amber-100",APPROVED:"bg-emerald-100",REJECTED:"bg-red-100",CHECKED_OUT:"bg-blue-100",RETURNED:"bg-green-100",OVERDUE:"bg-red-100",CANCELLED:"bg-slate-100"}[status];
  return <span className={`inline-block rounded-full px-2.5 py-1 text-sm font-medium ${color}`}>{loanLabels[status]}</span>;
}
