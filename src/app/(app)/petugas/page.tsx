import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  ClipboardCheck,
  FileText,
  User,
} from "lucide-react";
import { LoanBadge } from "@/components/loan-status";
import { requireRole } from "@/lib/auth/session";
import { formatJakartaDateTime } from "@/lib/date";
import { officerLoans } from "@/server/services/handover-service";

export default async function OfficerQueue() {
  await requireRole("OFFICER", "ADMIN");
  const loans = await officerLoans();

  return (
    <div className="grid max-w-4xl gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Serah Terima
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pilih nomor peminjaman untuk mencatat pengambilan, pengembalian,
            atau melihat bukti serah terima.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 tabular-nums">
          {loans.length} peminjaman
        </span>
      </div>

      {!loans.length ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <ClipboardCheck
            aria-hidden="true"
            className="mx-auto size-10 text-slate-400"
          />
          <p className="mt-3 text-sm font-medium text-slate-800">
            Belum ada peminjaman untuk serah terima.
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Peminjaman yang sudah disetujui akan muncul otomatis di sini.
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {loans.map((loan) => {
            const actionLabel =
              loan.status === "APPROVED"
                ? "Proses pengambilan"
                : loan.status === "CHECKED_OUT" || loan.status === "OVERDUE"
                  ? "Catat pengembalian"
                  : "Lihat bukti";
            const isPrimaryAction =
              loan.status === "APPROVED" ||
              loan.status === "CHECKED_OUT" ||
              loan.status === "OVERDUE";

            return (
              <article
                key={loan.id}
                className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-primary-200 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="grid min-w-0 gap-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2>
                      <Link
                        href={`/petugas/${loan.id}`}
                        className="group inline-flex min-h-10 items-center gap-2 rounded-lg border border-primary-200 bg-primary-50/75 px-3.5 py-2 font-mono text-sm font-bold text-primary-900 shadow-2xs transition duration-150 ease-out hover:-translate-y-0.5 hover:border-primary-800 hover:bg-primary-800 hover:text-white hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 active:translate-y-0 motion-reduce:transition-none"
                      >
                        <FileText
                          aria-hidden="true"
                          className="size-4 shrink-0 text-primary-700 transition-colors group-hover:text-primary-100"
                        />
                        <span>{loan.code}</span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="size-4 shrink-0 text-primary-700 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white motion-reduce:transition-none"
                        />
                      </Link>
                    </h2>
                    <LoanBadge loan={loan} />
                  </div>

                  <p className="flex items-center gap-1.5 text-sm font-medium text-slate-800">
                    <User
                      aria-hidden="true"
                      className="size-4 shrink-0 text-slate-400"
                    />
                    <span className="truncate">{loan.borrower.name}</span>
                  </p>

                  <div className="flex flex-col gap-1 text-xs text-slate-600 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock
                        aria-hidden="true"
                        className="size-3.5 shrink-0 text-slate-400"
                      />
                      Ambil: {formatJakartaDateTime(loan.pickupAt)} WIB
                    </span>
                    <span
                      aria-hidden="true"
                      className="hidden text-slate-300 sm:inline"
                    >
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      Kembali: {formatJakartaDateTime(loan.dueAt)} WIB
                    </span>
                  </div>
                </div>

                <Link
                  href={`/petugas/${loan.id}`}
                  className={`btn w-full shrink-0 sm:w-auto ${
                    isPrimaryAction ? "btn-primary" : "btn-outline"
                  }`}
                >
                  <span>{actionLabel}</span>
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
