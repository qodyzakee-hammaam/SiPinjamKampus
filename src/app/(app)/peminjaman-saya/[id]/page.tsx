import Link from "next/link";
import {notFound} from "next/navigation";
import {requireRole} from "@/lib/auth/session";
import {formatJakartaDateTime} from "@/lib/date";
import {getOwnLoan} from "@/server/services/booking-service";
import {LoanBadge} from "@/components/loan-status";
import {CancelLoan} from "@/components/cancel-loan";

export default async function LoanDetail({params}:PageProps<"/peminjaman-saya/[id]">) {
  const actor = await requireRole();
  const loan = await getOwnLoan(actor.id,(await params).id);
  if (!loan) notFound();
  return <div className="grid max-w-2xl gap-4">
    <Link href="/peminjaman-saya" className="text-emerald-900 underline">Kembali ke Peminjaman Saya</Link>
    <h1 className="text-3xl font-bold">{loan.code}</h1>
    <section className="grid gap-2 rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-xl font-semibold">Ringkasan peminjaman</h2><p><LoanBadge status={loan.status}/></p>
      <p>Kegiatan: {loan.eventName || "—"}</p><p>Tujuan: {loan.purpose}</p><p>Kontak: {loan.contactPhone || "—"}</p>
      <p>Pengambilan: {formatJakartaDateTime(loan.pickupAt)} WIB</p><p>Pengembalian: {formatJakartaDateTime(loan.dueAt)} WIB</p>
      <h3 className="font-semibold">Barang dipinjam</h3><ul>{loan.items.map(line=><li key={line.id}>{line.item.name} · {line.quantity} unit</li>)}</ul>
      {loan.documentUrl?.startsWith("/api/uploads/documents/") && <a className="text-emerald-900 underline" href={loan.documentUrl}>Buka dokumen pendukung</a>}
      {loan.cancelReason && <p>{loan.cancelReason}</p>}
    </section>
    {(loan.status==="APPROVED" || loan.status==="PENDING") && loan.pickupAt > new Date() && <CancelLoan id={loan.id}/>}
  </div>;
}
