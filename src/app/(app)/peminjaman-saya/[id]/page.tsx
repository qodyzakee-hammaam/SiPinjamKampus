import Link from "next/link";
import { ArrowUpRight, FileText, PackageOpen, RotateCcw } from "lucide-react";
import { BackLink } from "@/components/back-link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/session";
import { formatJakartaDateTime } from "@/lib/date";
import {
  getOwnLoan,
  listBookableItems,
} from "@/server/services/booking-service";
import { BookingForm } from "@/components/booking-form";
import { wibMinute } from "@/lib/catalog-dates";
import { LoanBadge } from "@/components/loan-status";
import { CancelLoan } from "@/components/cancel-loan";

export default async function LoanDetail({
  params,
}: PageProps<"/peminjaman-saya/[id]">) {
  const actor = await requireRole();
  const loan = await getOwnLoan(actor.id, (await params).id);
  if (!loan) notFound();
  return (
    <div className="grid max-w-2xl gap-4">
      <BackLink href="/peminjaman-saya">Kembali ke Peminjaman Saya</BackLink>
      <h1 className="text-3xl font-bold">{loan.code}</h1>
      <section className="grid gap-2 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-xl font-semibold">Ringkasan peminjaman</h2>
        <p>
          <LoanBadge loan={loan} />
        </p>
        <p>Kegiatan: {loan.eventName || "—"}</p>
        <p>Tujuan: {loan.purpose}</p>
        <p>Kontak: {loan.contactPhone || "—"}</p>
        <p>Pengambilan: {formatJakartaDateTime(loan.pickupAt)} WIB</p>
        <p>Pengembalian: {formatJakartaDateTime(loan.dueAt)} WIB</p>
        <h3 className="font-semibold">Barang dipinjam</h3>
        <ul>
          {loan.items.map((line) => (
            <li key={line.id}>
              {line.item.name} · {line.quantity} unit
            </li>
          ))}
        </ul>
        {loan.documentUrl?.startsWith("/api/uploads/documents/") && (
          <div className="pt-1">
            <a className="btn btn-outline btn-sm w-fit" href={loan.documentUrl}>
              <FileText aria-hidden="true" className="size-4" />
              <span>Buka dokumen pendukung</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </a>
          </div>
        )}
        {loan.cancelReason && <p>{loan.cancelReason}</p>}
        {loan.approvals.length > 0 && (
          <>
            <h3 className="font-semibold">Riwayat persetujuan</h3>
            <ol>
              {loan.approvals.map((a) => (
                <li key={a.id}>
                  {formatJakartaDateTime(a.decidedAt)} WIB ·{" "}
                  {
                    {
                      REVISION: "Diminta revisi",
                      REJECTED: "Ditolak",
                      APPROVED: "Disetujui",
                    }[a.decision]
                  }
                  {a.reason && `: ${a.reason}`}
                </li>
              ))}
            </ol>
          </>
        )}
        {loan.handovers.length > 0 ? (
          <div className="grid gap-2.5 border-t border-slate-100 pt-3">
            <h3 className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
              Bukti serah terima
            </h3>
            <div className="flex flex-wrap gap-2.5">
              {loan.handovers.map((h) => {
                const isCheckout = h.type === "CHECKOUT";
                return (
                  <Link
                    key={h.id}
                    className={`btn btn-sm w-full sm:w-auto ${
                      isCheckout
                        ? "btn-primary"
                        : "border border-emerald-700 bg-emerald-700 text-white shadow-sm hover:-translate-y-0.5 hover:border-emerald-800 hover:bg-emerald-800 focus-visible:outline-emerald-700 active:translate-y-0"
                    }`}
                    href={`/peminjaman-saya/${loan.id}/bukti/${h.id}`}
                  >
                    {isCheckout ? (
                      <PackageOpen
                        aria-hidden="true"
                        className="size-4 shrink-0"
                      />
                    ) : (
                      <RotateCcw
                        aria-hidden="true"
                        className="size-4 shrink-0"
                      />
                    )}
                    <span>
                      Bukti {isCheckout ? "pengambilan" : "pengembalian"}
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                  </Link>
                );
              })}
            </div>
          </div>
        ) : null}
      </section>
      {loan.status === "DRAFT" && (
        <section>
          <h2 className="text-xl font-semibold">Ubah pengajuan</h2>
          <BookingForm
            inventory={await listBookableItems()}
            draft={{
              id: loan.id,
              version: loan.updatedAt.toISOString(),
              purpose: loan.purpose,
              eventName: loan.eventName ?? "",
              contactPhone: loan.contactPhone ?? "",
              pickupAt: wibMinute(loan.pickupAt),
              dueAt: wibMinute(loan.dueAt),
              documentUrl: loan.documentUrl ?? "",
              items: loan.items.map(({ itemId, quantity }) => ({
                itemId,
                quantity,
              })),
            }}
          />
        </section>
      )}
      {(loan.status === "APPROVED" || loan.status === "PENDING") &&
        loan.pickupAt > new Date() && <CancelLoan id={loan.id} />}
    </div>
  );
}
