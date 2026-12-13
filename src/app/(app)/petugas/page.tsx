import Link from "next/link";
import { LoanBadge } from "@/components/loan-status";
import { requireRole } from "@/lib/auth/session";
import { formatJakartaDateTime } from "@/lib/date";
import { officerLoans } from "@/server/services/handover-service";

export default async function OfficerQueue() {
  await requireRole("OFFICER","ADMIN");
  const loans = await officerLoans();
  return <div className="grid max-w-3xl gap-4"><h1 className="text-3xl font-bold">Serah Terima</h1>
    {!loans.length && <p>Belum ada peminjaman untuk serah terima.</p>}
    {loans.map(loan=><article key={loan.id} className="grid gap-1 rounded-xl border bg-white p-4"><h2 className="font-semibold"><Link className="underline" href={`/petugas/${loan.id}`}>{loan.code}</Link></h2>
      <p>{loan.borrower.name} · <LoanBadge status={loan.status}/></p><p>Ambil: {formatJakartaDateTime(loan.pickupAt)} WIB · Kembali: {formatJakartaDateTime(loan.dueAt)} WIB</p>
    </article>)}</div>;
}
