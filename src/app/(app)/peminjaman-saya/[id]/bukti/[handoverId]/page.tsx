import {
  AlertTriangle,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  PackageOpen,
  RotateCcw,
  ShieldCheck,
  User,
} from "lucide-react";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { BrandLogo } from "@/components/brand-logo";
import { PrintReceipt } from "@/components/print-receipt";
import type { UnitCondition } from "@/generated/prisma/enums";
import { requireRole } from "@/lib/auth/session";
import { formatJakartaDateTime } from "@/lib/date";
import { conditionNames } from "@/lib/handover";
import { handoverReceipt } from "@/server/services/handover-service";

const conditionPillStyles: Record<UnitCondition, string> = {
  GOOD: "border-emerald-200 bg-emerald-50 text-emerald-800",
  MINOR_DAMAGE: "border-amber-200 bg-amber-50 text-amber-900",
  DAMAGED: "border-red-200 bg-red-50 text-red-800",
  LOST: "border-red-300 bg-red-100 text-red-900",
};

const conditionDotStyles: Record<UnitCondition, string> = {
  GOOD: "bg-emerald-600",
  MINOR_DAMAGE: "bg-amber-600",
  DAMAGED: "bg-red-600",
  LOST: "bg-red-700",
};

export default async function Receipt({
  params,
}: {
  params: Promise<{ id: string; handoverId: string }>;
}) {
  const actor = await requireRole();
  const { id, handoverId } = await params;
  const officer = actor.role === "OFFICER" || actor.role === "ADMIN";
  const h = await handoverReceipt(
    handoverId,
    id,
    officer ? undefined : actor.id,
  );
  if (!h) notFound();
  const isCheckout = h.type === "CHECKOUT";
  const rows = h.lines.length
    ? h.lines
    : h.loan.items.map((row) => ({
        itemId: row.itemId,
        itemName: row.item.name,
        quantity: row.quantity,
        condition: h.condition,
      }));
  const photos = h.photoUrls.filter((url) => url.startsWith("/api/uploads/"));
  const incidentUnits = rows
    .filter((row) => row.condition === "DAMAGED" || row.condition === "LOST")
    .reduce((sum, row) => sum + row.quantity, 0);
  const hasIncident = !isCheckout && incidentUnits > 0;
  const totalUnits = rows.reduce((sum, row) => sum + row.quantity, 0);

  return (
    <article
      className={`handover-receipt grid max-w-2xl gap-5 rounded-2xl border bg-white p-5 shadow-xs sm:p-6 print:gap-4 print:p-0 print:shadow-none ${
        isCheckout ? "border-primary-200/80" : "border-emerald-200/80"
      }`}
    >
      <BackLink
        href={officer ? `/petugas/${id}` : `/peminjaman-saya/${id}`}
        className="print:hidden"
      >
        Kembali ke peminjaman
      </BackLink>

      <header
        className={`rounded-xl bg-gradient-to-br p-5 text-white shadow-xs sm:p-6 print:border-2 print:bg-white print:bg-none print:text-slate-900 print:shadow-none ${
          isCheckout
            ? "from-primary-950 via-[#0e3f5e] to-primary-800 print:border-primary-800"
            : "from-emerald-950 via-emerald-900 to-emerald-700 print:border-emerald-700"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <BrandLogo className="size-10 sm:size-11" variant="badge" />
            <div className="min-w-0">
              <p
                className={`text-xs font-medium tracking-wide break-words print:text-slate-600 ${
                  isCheckout ? "text-primary-100" : "text-emerald-100"
                }`}
              >
                SiPinjam Kampus · {h.loan.code}
              </p>
              <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-white sm:text-[1.75rem] print:text-slate-900">
                Bukti {isCheckout ? "pengambilan" : "pengembalian"}
              </h1>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wider text-white uppercase backdrop-blur-xs ${
              isCheckout
                ? "print:border-primary-300 print:bg-primary-50 print:text-primary-900"
                : "print:border-emerald-300 print:bg-emerald-50 print:text-emerald-900"
            }`}
          >
            {isCheckout ? (
              <PackageOpen aria-hidden="true" className="size-3.5 shrink-0" />
            ) : (
              <RotateCcw aria-hidden="true" className="size-3.5 shrink-0" />
            )}
            <span>
              SERAH TERIMA · {isCheckout ? "PENGAMBILAN" : "PENGEMBALIAN"}
            </span>
          </span>
        </div>

        {!isCheckout ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/15 pt-3 print:border-slate-200">
            {hasIncident ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-900">
                <AlertTriangle
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-red-700"
                />
                <span>Insiden kondisi: {incidentUnits} unit rusak/hilang</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/40 bg-emerald-950/40 px-3 py-1 text-xs font-medium text-emerald-100 print:border-emerald-200 print:bg-emerald-50 print:text-emerald-900">
                <CheckCircle2
                  aria-hidden="true"
                  className="size-3.5 shrink-0"
                />
                <span>Pengembalian selesai tercatat</span>
              </span>
            )}
          </div>
        ) : null}
      </header>

      <dl
        className={`grid gap-3 rounded-xl border p-4 text-sm sm:grid-cols-3 print:border-slate-200 print:bg-slate-50 ${
          isCheckout
            ? "border-primary-200/80 bg-primary-50/60"
            : "border-emerald-200/80 bg-emerald-50/60"
        }`}
      >
        <div className="min-w-0">
          <dt
            className={`flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase ${
              isCheckout ? "text-primary-900" : "text-emerald-900"
            }`}
          >
            <User aria-hidden="true" className="size-3.5 shrink-0" />
            <span>Peminjam</span>
          </dt>
          <dd className="mt-1 font-semibold break-words text-slate-900">
            {h.loan.borrower.name}
            {h.loan.borrower.identityNo ? (
              <span className="mt-0.5 block text-xs font-normal text-slate-600 tabular-nums">
                {h.loan.borrower.identityNo}
              </span>
            ) : null}
          </dd>
        </div>

        <div className="min-w-0">
          <dt
            className={`flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase ${
              isCheckout ? "text-primary-900" : "text-emerald-900"
            }`}
          >
            <ShieldCheck aria-hidden="true" className="size-3.5 shrink-0" />
            <span>Petugas</span>
          </dt>
          <dd className="mt-1 font-semibold break-words text-slate-900">
            {h.officer.name}
          </dd>
        </div>

        <div className="min-w-0">
          <dt
            className={`flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase ${
              isCheckout ? "text-primary-900" : "text-emerald-900"
            }`}
          >
            <Clock aria-hidden="true" className="size-3.5 shrink-0" />
            <span>Waktu (WIB)</span>
          </dt>
          <dd className="mt-1 font-semibold text-slate-900 tabular-nums">
            {formatJakartaDateTime(h.createdAt)} WIB
          </dd>
        </div>
      </dl>

      <div
        className={`overflow-x-auto rounded-xl border print:border-slate-300 ${
          isCheckout ? "border-primary-200/70" : "border-emerald-200/70"
        }`}
      >
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Kondisi barang</caption>
          <thead
            className={`border-b text-xs font-semibold tracking-wide uppercase print:border-slate-300 print:bg-slate-100 print:text-slate-800 ${
              isCheckout
                ? "border-primary-200/70 bg-primary-50/70 text-primary-950"
                : "border-emerald-200/70 bg-emerald-50/70 text-emerald-950"
            }`}
          >
            <tr>
              <th scope="col" className="px-4 py-3">
                Barang
              </th>
              <th scope="col" className="px-4 py-3">
                Kondisi
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Jumlah
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {rows.map((row) => (
              <tr key={`${row.itemId}-${row.condition}`}>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {row.itemName}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${conditionPillStyles[row.condition]}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`size-1.5 rounded-full ${conditionDotStyles[row.condition]}`}
                    />
                    {conditionNames[row.condition]}
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-medium text-slate-800 tabular-nums">
                  {row.quantity}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-700">
            <tr>
              <td colSpan={2} className="px-4 py-2.5 tracking-wide uppercase">
                Total unit tercatat
              </td>
              <td className="px-4 py-2.5 text-right text-sm font-bold text-slate-900 tabular-nums">
                {totalUnits}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {h.notes ? (
        <div
          className={`flex items-start gap-2.5 rounded-xl border border-l-4 px-4 py-3 text-sm text-slate-700 print:border-slate-300 print:bg-slate-50 ${
            isCheckout
              ? "border-primary-100 border-l-primary-700 bg-primary-50/40"
              : "border-emerald-100 border-l-emerald-700 bg-emerald-50/40"
          }`}
        >
          <FileText
            aria-hidden="true"
            className={`mt-0.5 size-4 shrink-0 ${
              isCheckout ? "text-primary-800" : "text-emerald-700"
            }`}
          />
          <p className="min-w-0 break-words">
            <span className="font-semibold text-slate-900">Catatan:</span>{" "}
            {h.notes}
          </p>
        </div>
      ) : null}

      {photos.length > 0 ? (
        <div className="grid gap-2.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-600 uppercase">
            <Camera aria-hidden="true" className="size-3.5" />
            <span>Foto kondisi ({photos.length})</span>
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((url, i) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group block overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 ${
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
                      className={`size-3.5 shrink-0 text-slate-400 print:hidden ${
                        isCheckout
                          ? "group-hover:text-primary-800"
                          : "group-hover:text-emerald-700"
                      }`}
                    />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 print:border-slate-300">
        <PrintReceipt />
        <p className="text-xs text-slate-500">
          Dokumen resmi serah terima · SiPinjam Kampus
        </p>
      </div>
    </article>
  );
}
