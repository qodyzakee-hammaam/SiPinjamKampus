import Link from "next/link";
import { ArrowUpRight, Camera, FileText } from "lucide-react";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { HandoverForm } from "@/components/handover-form";
import { LoanBadge } from "@/components/loan-status";
import { requireRole } from "@/lib/auth/session";
import { formatJakartaDateTime } from "@/lib/date";
import { conditionNames } from "@/lib/handover";
import { handoverLoan } from "@/server/services/handover-service";

export default async function OfficerLoan({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("OFFICER", "ADMIN");
  const loan = await handoverLoan((await params).id);
  if (!loan) notFound();
  const items = loan.items.map((row) => ({
    itemId: row.itemId,
    name: row.item.name,
    quantity: row.quantity,
  }));
  const type =
    loan.status === "APPROVED"
      ? "CHECKOUT"
      : loan.status === "CHECKED_OUT" || loan.status === "OVERDUE"
        ? "RETURN"
        : null;

  return (
    <div className="grid max-w-3xl gap-5">
      <BackLink href="/petugas">Kembali ke Serah Terima</BackLink>

      <div className="grid gap-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-mono text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {loan.code}
          </h1>
          <LoanBadge loan={loan} />
        </div>
        <p className="text-sm text-slate-600">
          {loan.borrower.name}
          {loan.borrower.identityNo ? ` · ${loan.borrower.identityNo}` : ""}
        </p>
      </div>

      {loan.handovers.map((h) => {
        const photos = h.photoUrls.filter((url) =>
          url.startsWith("/api/uploads/"),
        );
        return (
          <section
            className="grid gap-3.5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            key={h.id}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Kondisi{" "}
                  {h.type === "CHECKOUT"
                    ? "saat pengambilan"
                    : "saat pengembalian"}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Dicatat pada {formatJakartaDateTime(h.createdAt)} WIB
                </p>
              </div>
              <Link
                href={`/peminjaman-saya/${loan.id}/bukti/${h.id}`}
                className="btn btn-outline btn-sm"
              >
                <FileText aria-hidden="true" className="size-3.5" />
                <span>
                  Lihat bukti{" "}
                  {h.type === "CHECKOUT" ? "pengambilan" : "pengembalian"}
                </span>
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>

            {h.lines.length ? (
              <ul className="grid gap-1.5 text-sm text-slate-800">
                {h.lines.map((line) => (
                  <li
                    key={`${line.itemId}-${line.condition}`}
                    className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-3 py-2"
                  >
                    <span className="font-medium text-slate-900">
                      {line.itemName}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        line.condition === "GOOD"
                          ? "bg-primary-100 text-primary-900"
                          : line.condition === "MINOR_DAMAGE"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-red-100 text-red-900"
                      }`}
                    >
                      {conditionNames[line.condition]}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-slate-700 tabular-nums">
                      {line.quantity} unit
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-800">
                {conditionNames[h.condition]}
              </p>
            )}

            {h.notes ? (
              <p className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-sm text-slate-700">
                <span className="font-medium text-slate-900">Catatan:</span>{" "}
                {h.notes}
              </p>
            ) : null}

            {photos.length > 0 ? (
              <div className="grid gap-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                  <Camera aria-hidden="true" className="size-3.5" />
                  <span>Foto kondisi ({photos.length})</span>
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {photos.map((url, i) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition hover:border-primary-300 hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt=""
                          className="size-full object-cover transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:transition-none"
                        />
                      </div>
                      <span className="flex items-center justify-between gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 group-hover:text-primary-900">
                        <span>Foto kondisi {i + 1}</span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="size-3.5 shrink-0 text-slate-400 group-hover:text-primary-800"
                        />
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
          </section>
        );
      })}

      {type && <HandoverForm loanId={loan.id} type={type} items={items} />}
    </div>
  );
}
