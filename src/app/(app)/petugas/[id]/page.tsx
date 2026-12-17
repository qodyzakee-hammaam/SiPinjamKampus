import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  Camera,
  CheckCircle2,
  FileText,
  PackageOpen,
  RotateCcw,
  User,
} from "lucide-react";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { HandoverForm } from "@/components/handover-form";
import { LoanBadge } from "@/components/loan-status";
import { requireRole } from "@/lib/auth/session";
import { formatJakartaDateTime } from "@/lib/date";
import { conditionNames } from "@/lib/handover";
import { effectiveStatus } from "@/server/services/dashboard";
import { handoverLoan } from "@/server/services/handover-service";

export default async function OfficerLoan({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("OFFICER", "ADMIN");
  const loan = await handoverLoan((await params).id);
  if (!loan) notFound();

  const currentStatus = effectiveStatus(loan, new Date());
  const isOverdue = currentStatus === "OVERDUE";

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

      <header
        className={`relative overflow-hidden rounded-2xl border bg-white p-5 shadow-xs ${
          isOverdue
            ? "border-red-200"
            : currentStatus === "RETURNED"
              ? "border-emerald-200"
              : currentStatus === "CHECKED_OUT"
                ? "border-emerald-200"
                : "border-primary-200"
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-1 ${
            isOverdue
              ? "bg-red-700"
              : currentStatus === "RETURNED" || currentStatus === "CHECKED_OUT"
                ? "bg-emerald-700"
                : "bg-primary-800"
          }`}
        />

        <div className="grid gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {loan.code}
            </h1>
            <LoanBadge loan={loan} />
            {isOverdue ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-900">
                <AlertTriangle
                  aria-hidden="true"
                  className="size-3.5 text-red-700"
                />
                <span>Lewat batas kembali</span>
              </span>
            ) : currentStatus === "RETURNED" ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
                <CheckCircle2
                  aria-hidden="true"
                  className="size-3.5 text-emerald-700"
                />
                <span>Siklus selesai</span>
              </span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5 text-sm text-slate-700 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
            <p className="inline-flex items-center gap-1.5 font-medium text-slate-800">
              <User
                aria-hidden="true"
                className="size-4 shrink-0 text-slate-400"
              />
              <span>
                {loan.borrower.name}
                {loan.borrower.identityNo
                  ? ` · ${loan.borrower.identityNo}`
                  : ""}
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-slate-400"
                />
                Ambil: {formatJakartaDateTime(loan.pickupAt)} WIB
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span
                className={
                  isOverdue ? "font-semibold text-red-800" : "text-slate-600"
                }
              >
                Kembali: {formatJakartaDateTime(loan.dueAt)} WIB
              </span>
            </div>
          </div>
        </div>
      </header>

      {loan.handovers.map((h) => {
        const isCheckout = h.type === "CHECKOUT";
        const photos = h.photoUrls.filter((url) =>
          url.startsWith("/api/uploads/"),
        );
        const incidentLines = h.lines.filter(
          (line) => line.condition === "DAMAGED" || line.condition === "LOST",
        );
        const incidentUnits = incidentLines.reduce(
          (sum, line) => sum + line.quantity,
          0,
        );
        const hasIncident =
          !isCheckout &&
          (incidentLines.length > 0 ||
            h.condition === "DAMAGED" ||
            h.condition === "LOST");

        return (
          <section
            key={h.id}
            className={`relative overflow-hidden rounded-2xl border bg-white shadow-xs ${
              isCheckout
                ? "border-primary-200/90"
                : hasIncident
                  ? "border-emerald-200 ring-1 ring-red-200/70"
                  : "border-emerald-200/90"
            }`}
          >
            <span
              aria-hidden="true"
              className={`block h-1.5 w-full ${
                isCheckout ? "bg-primary-800" : "bg-emerald-700"
              }`}
            />

            <div
              className={`flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
                isCheckout
                  ? "border-primary-100 bg-primary-50/70"
                  : "border-emerald-100 bg-emerald-50/70"
              }`}
            >
              <div className="flex min-w-0 items-start gap-3">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl text-white shadow-2xs ${
                    isCheckout ? "bg-primary-800" : "bg-emerald-700"
                  }`}
                >
                  {isCheckout ? (
                    <PackageOpen className="size-5" />
                  ) : (
                    <RotateCcw className="size-5" />
                  )}
                </span>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase ${
                        isCheckout
                          ? "bg-primary-100 text-primary-900"
                          : "bg-emerald-100 text-emerald-900"
                      }`}
                    >
                      {isCheckout ? "PENGAMBILAN" : "PENGEMBALIAN"}
                    </span>
                    {hasIncident ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-900">
                        <AlertTriangle
                          aria-hidden="true"
                          className="size-3 shrink-0 text-red-700"
                        />
                        <span>
                          Insiden kondisi
                          {incidentUnits > 0 ? ` · ${incidentUnits} unit` : ""}
                        </span>
                      </span>
                    ) : null}
                  </div>

                  <h2 className="mt-1 text-base font-bold text-slate-900">
                    Kondisi{" "}
                    {isCheckout ? "saat pengambilan" : "saat pengembalian"}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Dicatat pada {formatJakartaDateTime(h.createdAt)} WIB
                  </p>
                </div>
              </div>

              <Link
                href={`/peminjaman-saya/${loan.id}/bukti/${h.id}`}
                className={`inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition duration-150 ease-out hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 active:translate-y-0 motion-reduce:transition-none sm:w-auto ${
                  isCheckout
                    ? "bg-primary-800 hover:bg-primary-900 focus-visible:outline-primary-700"
                    : "bg-emerald-700 hover:bg-emerald-800 focus-visible:outline-emerald-700"
                }`}
              >
                <FileText aria-hidden="true" className="size-3.5 shrink-0" />
                <span>
                  Lihat bukti {isCheckout ? "pengambilan" : "pengembalian"}
                </span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-3.5 shrink-0"
                />
              </Link>
            </div>

            <div className="grid gap-4 p-5">
              {h.lines.length ? (
                <ul className="grid gap-2 text-sm text-slate-800">
                  {h.lines.map((line) => {
                    const isLineIncident =
                      line.condition === "DAMAGED" || line.condition === "LOST";
                    return (
                      <li
                        key={`${line.itemId}-${line.condition}`}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${
                          isLineIncident
                            ? "border-red-200 bg-red-50/60"
                            : "border-slate-100 bg-slate-50/80"
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {line.itemName}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              line.condition === "GOOD"
                                ? isCheckout
                                  ? "bg-primary-100 text-primary-900"
                                  : "bg-emerald-100 text-emerald-900"
                                : line.condition === "MINOR_DAMAGE"
                                  ? "border border-amber-200 bg-amber-100 text-amber-900"
                                  : "border border-red-200 bg-red-100 text-red-900"
                            }`}
                          >
                            {conditionNames[line.condition]}
                          </span>
                        </div>
                        <span className="text-xs font-semibold text-slate-700 tabular-nums">
                          {line.quantity} unit
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-slate-800">
                  {conditionNames[h.condition]}
                </p>
              )}

              {h.notes ? (
                <p
                  className={`rounded-xl border px-3.5 py-2.5 text-sm text-slate-700 ${
                    isCheckout
                      ? "border-primary-100 bg-primary-50/35"
                      : "border-emerald-100 bg-emerald-50/35"
                  }`}
                >
                  <span className="font-semibold text-slate-900">Catatan:</span>{" "}
                  {h.notes}
                </p>
              ) : null}

              {photos.length > 0 ? (
                <div className="grid gap-2.5">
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
                        className={`group overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 ${
                          isCheckout
                            ? "hover:border-primary-300 focus-visible:outline-primary-700"
                            : "hover:border-emerald-300 focus-visible:outline-emerald-700"
                        }`}
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={url}
                            alt=""
                            className="size-full object-cover transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:transition-none"
                          />
                        </div>
                        <span
                          className={`flex items-center justify-between gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 ${
                            isCheckout
                              ? "group-hover:text-primary-900"
                              : "group-hover:text-emerald-900"
                          }`}
                        >
                          <span>Foto kondisi {i + 1}</span>
                          <ArrowUpRight
                            aria-hidden="true"
                            className={`size-3.5 shrink-0 text-slate-400 ${
                              isCheckout
                                ? "group-hover:text-primary-800"
                                : "group-hover:text-emerald-800"
                            }`}
                          />
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        );
      })}

      {type && <HandoverForm loanId={loan.id} type={type} items={items} />}
    </div>
  );
}
