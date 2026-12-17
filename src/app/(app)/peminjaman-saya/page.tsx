import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  ClipboardList,
  FileCheck,
  FileText,
  Filter,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { formatJakartaDateTime } from "@/lib/date";
import { loanLabels, LoanBadge } from "@/components/loan-status";
import { GlideSelect } from "@/components/ui/glide-select";
import { LoanStatus } from "@/generated/prisma/enums";
import { listOwnLoans } from "@/server/services/booking-service";

export default async function MyLoans({
  searchParams,
}: PageProps<"/peminjaman-saya">) {
  const actor = await requireRole();
  const { status } = await searchParams;
  const filter = Object.values(LoanStatus).find((value) => value === status);
  const loans = await listOwnLoans(actor.id, filter);

  return (
    <div className="grid max-w-4xl gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Peminjaman Saya
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pantau status pengajuan, jadwal pengambilan, serta unduh bukti serah
            terima Anda.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 tabular-nums">
          {loans.length} peminjaman
        </span>
      </div>

      <form
        className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-end"
        action="/peminjaman-saya"
      >
        <div className="grid flex-1 gap-1.5 text-sm font-medium text-slate-800 sm:max-w-xs">
          <label htmlFor="my-loans-status">Status peminjaman</label>
          <GlideSelect
            key={`status-${filter || "all"}`}
            id="my-loans-status"
            name="status"
            ariaLabel="Status peminjaman"
            defaultValue={filter || ""}
            placeholder="Semua status"
            showTags={false}
            options={[
              { value: "", label: "Semua status" },
              ...Object.entries(loanLabels).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
          />
        </div>
        <button type="submit" className="btn btn-outline w-full sm:w-auto">
          <Filter aria-hidden="true" className="size-4" />
          <span>Terapkan</span>
        </button>
      </form>

      {loans.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <ClipboardList
            aria-hidden="true"
            className="mx-auto size-10 text-slate-400"
          />
          <p className="mt-3 text-sm font-semibold text-slate-900">
            Tidak ada peminjaman untuk ditampilkan.
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Ajukan peminjaman barang dari katalog untuk mulai meminjam.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {loans.map((loan) => {
            const checkoutReceipt = loan.handovers.find(
              (h) => h.type === "CHECKOUT",
            );
            const returnReceipt = loan.handovers.find(
              (h) => h.type === "RETURN",
            );

            return (
              <li
                key={loan.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-primary-200 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="grid min-w-0 gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      href={`/peminjaman-saya/${loan.id}`}
                      className="group inline-flex min-h-10 items-center gap-2 rounded-lg border border-primary-200 bg-primary-50/75 px-3 py-1.5 font-mono text-sm font-bold text-primary-900 shadow-2xs transition duration-150 ease-out hover:-translate-y-0.5 hover:border-primary-800 hover:bg-primary-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 motion-reduce:transition-none"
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
                    <LoanBadge loan={loan} />
                  </div>

                  {loan.eventName ? (
                    <p className="truncate text-sm font-medium text-slate-900">
                      {loan.eventName}
                    </p>
                  ) : null}

                  <p className="flex items-center gap-1.5 text-xs text-slate-600">
                    <CalendarClock
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-slate-400"
                    />
                    <span>
                      {formatJakartaDateTime(loan.pickupAt)} –{" "}
                      {formatJakartaDateTime(loan.dueAt)} WIB
                    </span>
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:shrink-0 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
                  {checkoutReceipt ? (
                    <Link
                      href={`/peminjaman-saya/${loan.id}/bukti/${checkoutReceipt.id}`}
                      className="btn btn-primary btn-sm w-full sm:w-auto"
                    >
                      <FileCheck aria-hidden="true" className="size-4" />
                      <span>Bukti pengambilan</span>
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  ) : null}
                  {returnReceipt ? (
                    <Link
                      href={`/peminjaman-saya/${loan.id}/bukti/${returnReceipt.id}`}
                      className="btn btn-outline btn-sm w-full sm:w-auto"
                    >
                      <FileCheck aria-hidden="true" className="size-4" />
                      <span>Bukti pengembalian</span>
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  ) : null}
                  {!checkoutReceipt && !returnReceipt ? (
                    <Link
                      href={`/peminjaman-saya/${loan.id}`}
                      className="btn btn-outline btn-sm w-full sm:w-auto"
                    >
                      <span>Lihat detail</span>
                      <ArrowRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
