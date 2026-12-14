import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { notFound } from "next/navigation";
import { LoanBadge } from "@/components/loan-status";
import { requireRole } from "@/lib/auth/session";
import { formatJakartaDateTime } from "@/lib/date";
import { getItemHistory } from "@/server/services/loan-report";

export default async function ItemHistory({
  params,
}: PageProps<"/barang/[id]/riwayat">) {
  await requireRole("OFFICER", "ADMIN");
  const item = await getItemHistory((await params).id);
  if (!item) notFound();
  return (
    <div className="grid max-w-2xl gap-4">
      <BackLink href="/barang">Kembali ke Kelola Barang</BackLink>
      <h1 className="text-2xl font-bold">Riwayat peminjaman: {item.name}</h1>
      {item.loanItems.length ? (
        <ol className="grid gap-3">
          {item.loanItems.map(({ id, quantity, loan }) => (
            <li
              key={id}
              className="grid gap-1 rounded-xl border border-slate-200 bg-white p-4"
            >
              <h2>
                <Link
                  href={`/petugas/${loan.id}`}
                  className="font-semibold text-primary-900 underline"
                >
                  {loan.code}
                </Link>
              </h2>
              <p>
                {loan.borrower.name} · {quantity} unit
              </p>
              <p>Pengambilan: {formatJakartaDateTime(loan.pickupAt)} WIB</p>
              <p>Jatuh tempo: {formatJakartaDateTime(loan.dueAt)} WIB</p>
              <p>
                <LoanBadge loan={loan} />
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <p>Belum ada peminjaman untuk barang ini.</p>
      )}
    </div>
  );
}
