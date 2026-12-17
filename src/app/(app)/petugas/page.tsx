import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  PackageOpen,
  RotateCcw,
  User,
} from "lucide-react";
import { LoanBadge } from "@/components/loan-status";
import { requireRole } from "@/lib/auth/session";
import { formatJakartaDateTime } from "@/lib/date";
import { effectiveStatus } from "@/server/services/dashboard";
import { officerLoans } from "@/server/services/handover-service";

type HandoverStage = "APPROVED" | "CHECKED_OUT" | "OVERDUE" | "RETURNED";

const STAGE_STYLES: Record<
  HandoverStage,
  {
    accentBar: string;
    cardClass: string;
    codeLinkClass: string;
    codeIconClass: string;
    codeArrowClass: string;
    stagePillClass: string;
    stageLabel: string;
    actionLabel: string;
    actionClass: string;
    dueDateClass: string;
  }
> = {
  APPROVED: {
    accentBar: "bg-primary-800",
    cardClass:
      "border-slate-200 bg-white hover:border-primary-300 hover:shadow-sm",
    codeLinkClass:
      "border-primary-200 bg-primary-50/80 text-primary-900 hover:border-primary-800 hover:bg-primary-800 hover:text-white focus-visible:outline-primary-700",
    codeIconClass: "text-primary-700 group-hover:text-primary-100",
    codeArrowClass: "text-primary-700 group-hover:text-white",
    stagePillClass:
      "bg-primary-50 text-primary-900 ring-1 ring-inset ring-primary-200",
    stageLabel: "Pengambilan",
    actionLabel: "Proses pengambilan",
    actionClass:
      "bg-primary-800 text-white shadow-sm hover:-translate-y-0.5 hover:bg-primary-900 focus-visible:outline-primary-700 active:translate-y-0",
    dueDateClass: "text-slate-600",
  },
  CHECKED_OUT: {
    accentBar: "bg-emerald-700",
    cardClass:
      "border-slate-200 bg-white hover:border-emerald-300 hover:shadow-sm",
    codeLinkClass:
      "border-emerald-200 bg-emerald-50/80 text-emerald-900 hover:border-emerald-700 hover:bg-emerald-700 hover:text-white focus-visible:outline-emerald-700",
    codeIconClass: "text-emerald-700 group-hover:text-emerald-100",
    codeArrowClass: "text-emerald-700 group-hover:text-white",
    stagePillClass:
      "bg-emerald-50 text-emerald-900 ring-1 ring-inset ring-emerald-200",
    stageLabel: "Siap kembali",
    actionLabel: "Catat pengembalian",
    actionClass:
      "bg-emerald-700 text-white shadow-sm hover:-translate-y-0.5 hover:bg-emerald-800 focus-visible:outline-emerald-700 active:translate-y-0",
    dueDateClass: "text-slate-600",
  },
  OVERDUE: {
    accentBar: "bg-red-700",
    cardClass:
      "border-red-200 bg-red-50/25 hover:border-red-300 hover:shadow-sm",
    codeLinkClass:
      "border-red-200 bg-red-50 text-red-900 hover:border-red-700 hover:bg-red-700 hover:text-white focus-visible:outline-red-700",
    codeIconClass: "text-red-700 group-hover:text-red-100",
    codeArrowClass: "text-red-700 group-hover:text-white",
    stagePillClass: "bg-red-50 text-red-900 ring-1 ring-inset ring-red-200",
    stageLabel: "Terlambat",
    actionLabel: "Catat pengembalian",
    actionClass:
      "bg-red-700 text-white shadow-sm hover:-translate-y-0.5 hover:bg-red-800 focus-visible:outline-red-700 active:translate-y-0",
    dueDateClass: "font-semibold text-red-800",
  },
  RETURNED: {
    accentBar: "bg-emerald-600/75",
    cardClass:
      "border-slate-200 bg-white hover:border-emerald-200 hover:shadow-sm",
    codeLinkClass:
      "border-slate-200 bg-slate-50 text-slate-900 hover:border-emerald-700 hover:bg-emerald-700 hover:text-white focus-visible:outline-emerald-700",
    codeIconClass: "text-emerald-700 group-hover:text-emerald-100",
    codeArrowClass: "text-slate-500 group-hover:text-white",
    stagePillClass:
      "bg-emerald-50/75 text-emerald-900 ring-1 ring-inset ring-emerald-200/90",
    stageLabel: "Selesai · Bukti",
    actionLabel: "Lihat bukti",
    actionClass:
      "border border-emerald-300 bg-emerald-50/70 text-emerald-900 hover:-translate-y-0.5 hover:border-emerald-700 hover:bg-emerald-700 hover:text-white focus-visible:outline-emerald-700 active:translate-y-0",
    dueDateClass: "text-slate-600",
  },
};

function resolveStage(status: string): HandoverStage {
  if (status === "APPROVED") return "APPROVED";
  if (status === "CHECKED_OUT") return "CHECKED_OUT";
  if (status === "OVERDUE") return "OVERDUE";
  return "RETURNED";
}

function StageIcon({
  stage,
  className,
}: {
  stage: HandoverStage;
  className?: string;
}) {
  if (stage === "APPROVED") {
    return <PackageOpen aria-hidden="true" className={className} />;
  }
  if (stage === "CHECKED_OUT") {
    return <RotateCcw aria-hidden="true" className={className} />;
  }
  if (stage === "OVERDUE") {
    return <AlertTriangle aria-hidden="true" className={className} />;
  }
  return <CheckCircle2 aria-hidden="true" className={className} />;
}

export default async function OfficerQueue() {
  await requireRole("OFFICER", "ADMIN");
  const loans = await officerLoans();
  const now = new Date();

  const items = loans.map((loan) => ({
    loan,
    stage: resolveStage(effectiveStatus(loan, now)),
  }));

  const counts = {
    APPROVED: items.filter((item) => item.stage === "APPROVED").length,
    CHECKED_OUT: items.filter((item) => item.stage === "CHECKED_OUT").length,
    OVERDUE: items.filter((item) => item.stage === "OVERDUE").length,
    RETURNED: items.filter((item) => item.stage === "RETURNED").length,
  };

  const summaryCards = [
    {
      key: "APPROVED",
      label: "Menunggu Pengambilan",
      count: counts.APPROVED,
      icon: PackageOpen,
      surface: "border-primary-200 bg-primary-50/60",
      iconWrap: "bg-primary-800 text-white",
      countClass: "text-primary-950",
      labelClass: "text-primary-900",
    },
    {
      key: "CHECKED_OUT",
      label: "Sedang Dipinjam",
      sublabel: "Siap kembali",
      count: counts.CHECKED_OUT,
      icon: RotateCcw,
      surface: "border-emerald-200 bg-emerald-50/60",
      iconWrap: "bg-emerald-700 text-white",
      countClass: "text-emerald-950",
      labelClass: "text-emerald-900",
    },
    {
      key: "OVERDUE",
      label: "Terlambat",
      sublabel: "Butuh tindak lanjut",
      count: counts.OVERDUE,
      icon: AlertTriangle,
      surface: "border-red-200 bg-red-50/65",
      iconWrap: "bg-red-700 text-white",
      countClass: "text-red-950",
      labelClass: "text-red-900",
    },
    {
      key: "RETURNED",
      label: "Selesai",
      sublabel: "Bukti tersedia",
      count: counts.RETURNED,
      icon: CheckCircle2,
      surface: "border-slate-200 bg-slate-50/80",
      iconWrap: "bg-emerald-100 text-emerald-800",
      countClass: "text-slate-900",
      labelClass: "text-slate-700",
    },
  ];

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

      <section
        aria-label="Ringkasan status serah terima"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3"
      >
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.key}
              className={`flex items-start gap-2.5 rounded-xl border p-3 sm:p-3.5 ${card.surface}`}
            >
              <span
                aria-hidden="true"
                className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg ${card.iconWrap}`}
              >
                <Icon className="size-4" />
              </span>
              <div className="min-w-0">
                <p
                  className={`text-xl leading-tight font-bold tabular-nums sm:text-2xl ${card.countClass}`}
                >
                  {card.count}
                </p>
                <p
                  className={`mt-0.5 text-xs leading-snug font-semibold ${card.labelClass}`}
                >
                  {card.label}
                </p>
                {card.sublabel ? (
                  <p className="text-[11px] leading-tight text-slate-600">
                    {card.sublabel}
                  </p>
                ) : null}
              </div>
            </div>
          );
        })}
      </section>

      {!items.length ? (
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
          {items.map(({ loan, stage }) => {
            const style = STAGE_STYLES[stage];

            return (
              <article
                key={loan.id}
                className={`relative flex flex-col gap-4 overflow-hidden rounded-xl border p-4 pl-5 shadow-xs transition sm:flex-row sm:items-center sm:justify-between sm:p-5 sm:pl-6 ${style.cardClass}`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 w-1 ${style.accentBar}`}
                />

                <div className="grid min-w-0 gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2>
                      <Link
                        href={`/petugas/${loan.id}`}
                        className={`group inline-flex min-h-11 items-center gap-2 rounded-lg border px-3.5 py-2 font-mono text-sm font-bold shadow-2xs transition duration-150 ease-out hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 active:translate-y-0 motion-reduce:transition-none ${style.codeLinkClass}`}
                      >
                        <FileText
                          aria-hidden="true"
                          className={`size-4 shrink-0 transition-colors ${style.codeIconClass}`}
                        />
                        <span>{loan.code}</span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className={`size-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none ${style.codeArrowClass}`}
                        />
                      </Link>
                    </h2>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${style.stagePillClass}`}
                    >
                      <StageIcon stage={stage} className="size-3.5 shrink-0" />
                      <span>{style.stageLabel}</span>
                    </span>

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
                    <span
                      className={`inline-flex items-center gap-1.5 ${style.dueDateClass}`}
                    >
                      Kembali: {formatJakartaDateTime(loan.dueAt)} WIB
                    </span>
                  </div>
                </div>

                <Link
                  href={`/petugas/${loan.id}`}
                  className={`inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none sm:w-auto ${style.actionClass}`}
                >
                  <StageIcon stage={stage} className="size-4 shrink-0" />
                  <span>{style.actionLabel}</span>
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
