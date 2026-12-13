import Link from "next/link";
import { requireRole } from "@/lib/auth/session";
import { formatJakartaDateTime } from "@/lib/date";
import { loanLabels, LoanBadge } from "@/components/loan-status";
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
    <>
      <h1 className="text-3xl font-bold">Peminjaman Saya</h1>
      <form
        className="my-4 flex flex-wrap items-end gap-3"
        action="/peminjaman-saya"
      >
        <label>
          Status peminjaman
          <select
            className="ml-2 rounded border bg-white p-2"
            name="status"
            defaultValue={filter || ""}
          >
            <option value="">Semua status</option>
            {Object.entries(loanLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button className="rounded border px-3 py-2">Terapkan</button>
      </form>
      {loans.length === 0 && <p>Tidak ada peminjaman untuk ditampilkan.</p>}
      <ul className="grid gap-3">
        {loans.map((loan) => (
          <li
            key={loan.id}
            className="rounded-xl border border-slate-200 bg-white p-4"
          >
            <Link
              className="mr-3 font-semibold text-primary-900 underline"
              href={`/peminjaman-saya/${loan.id}`}
            >
              {loan.code}
            </Link>
            <LoanBadge loan={loan} />
            <p>{loan.eventName}</p>
            <p>
              {formatJakartaDateTime(loan.pickupAt)} –{" "}
              {formatJakartaDateTime(loan.dueAt)} WIB
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
