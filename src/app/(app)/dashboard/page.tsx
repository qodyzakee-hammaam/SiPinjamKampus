import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckSquare,
  ClipboardCheck,
  Clock,
  PackageCheck,
  RotateCcw,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { formatJakartaDateTime } from "@/lib/date";
import { getDashboard } from "@/server/services/dashboard";

const queueMeta = {
  pickups: {
    title: "Pengambilan hari ini",
    icon: PackageCheck,
    badge: "bg-primary-100 text-primary-900",
    accent: "border-l-primary-700",
  },
  returns: {
    title: "Pengembalian hari ini",
    icon: RotateCcw,
    badge: "bg-sky-100 text-sky-900",
    accent: "border-l-sky-600",
  },
  overdue: {
    title: "Terlambat",
    icon: AlertTriangle,
    badge: "bg-red-100 text-red-900",
    accent: "border-l-red-600",
  },
  pending: {
    title: "Menunggu persetujuan",
    icon: Clock,
    badge: "bg-amber-100 text-amber-900",
    accent: "border-l-amber-500",
  },
} as const;

type QueueKey = keyof typeof queueMeta;

export default async function Dashboard() {
  await requireRole("OFFICER", "ADMIN");
  const groups = await getDashboard();
  const canHandover = true;
  const canApprove = true;
  const handoverLoad =
    groups.pickups.length + groups.returns.length + groups.overdue.length;

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Ringkasan Peminjaman
        </h1>
        <p className="text-sm text-slate-600">
          Jadwal pengambilan, pengembalian, dan persetujuan fasilitas kampus
          dalam Waktu Indonesia Barat.
        </p>
      </div>

      <div
        className={`grid gap-3 ${canHandover && canApprove ? "sm:grid-cols-2" : "sm:max-w-md"}`}
      >
        {canHandover ? (
          <Link
            href="/petugas"
            className="group flex min-h-14 items-center justify-between gap-4 rounded-xl border border-primary-800 bg-primary-800 px-5 py-4 text-white shadow-sm transition duration-150 ease-out hover:-translate-y-0.5 hover:bg-primary-900 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 active:translate-y-0 motion-reduce:transition-none"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white transition-colors group-hover:bg-white/25"
              >
                <ClipboardCheck className="size-5" />
              </span>
              <div className="min-w-0">
                <span className="block text-sm font-semibold sm:text-base">
                  Buka serah terima
                </span>
                <span
                  aria-hidden="true"
                  className="mt-0.5 block truncate text-xs text-primary-100"
                >
                  {handoverLoad > 0
                    ? `${handoverLoad} jadwal aktif perlu ditangani`
                    : "Lihat daftar pengambilan & pengembalian"}
                </span>
              </div>
            </div>
            <ArrowRight
              aria-hidden="true"
              className="size-5 shrink-0 text-primary-100 transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transition-none"
            />
          </Link>
        ) : null}

        {canApprove ? (
          <Link
            href="/persetujuan"
            className="group flex min-h-14 items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 text-slate-900 shadow-xs transition duration-150 ease-out hover:-translate-y-0.5 hover:border-primary-300 hover:bg-primary-50/50 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 active:translate-y-0 motion-reduce:transition-none"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <span
                aria-hidden="true"
                className={`flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors ${
                  groups.pending.length > 0
                    ? "bg-amber-100 text-amber-900 group-hover:bg-amber-200"
                    : "bg-primary-50 text-primary-800 group-hover:bg-primary-100"
                }`}
              >
                <CheckSquare className="size-5" />
              </span>
              <div className="min-w-0">
                <span className="block text-sm font-semibold text-slate-900 sm:text-base">
                  Buka antrean persetujuan
                </span>
                <span
                  aria-hidden="true"
                  className="mt-0.5 block truncate text-xs text-slate-600"
                >
                  {groups.pending.length > 0
                    ? `${groups.pending.length} pengajuan menunggu keputusan`
                    : "Tidak ada antrean menunggu saat ini"}
                </span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {groups.pending.length > 0 ? (
                <span
                  aria-hidden="true"
                  className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900 tabular-nums"
                >
                  {groups.pending.length}
                </span>
              ) : null}
              <ArrowRight
                aria-hidden="true"
                className="size-5 text-slate-400 transition-transform duration-150 group-hover:translate-x-1 group-hover:text-primary-800 motion-reduce:transition-none"
              />
            </div>
          </Link>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {(Object.keys(queueMeta) as QueueKey[]).map((key) => {
          const meta = queueMeta[key];
          const Icon = meta.icon;
          const rows = groups[key];
          return (
            <section
              key={key}
              className={`rounded-xl border border-slate-200 border-l-4 ${meta.accent} bg-white p-5 shadow-xs`}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <Icon
                    aria-hidden="true"
                    className="size-4 shrink-0 text-slate-600"
                  />
                  <span>
                    {meta.title} ({rows.length})
                  </span>
                </h2>
                <span
                  aria-hidden="true"
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${meta.badge}`}
                >
                  {rows.length}
                </span>
              </div>

              {!rows.length ? (
                <p className="mt-3 rounded-lg bg-slate-50 px-3.5 py-3 text-sm text-slate-600">
                  Tidak ada peminjaman.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100">
                  {rows.map((row) => {
                    const href =
                      key === "pending"
                        ? "/persetujuan"
                        : canHandover
                          ? `/petugas/${row.id}`
                          : null;
                    const scheduleLabel =
                      key === "pickups" || key === "pending"
                        ? "Ambil"
                        : "Kembali";
                    const scheduleTime = formatJakartaDateTime(
                      key === "pickups" || key === "pending"
                        ? row.pickupAt
                        : row.dueAt,
                    );
                    const content = (
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm text-slate-900">
                            <b className="font-mono font-semibold text-primary-900">
                              {row.code}
                            </b>{" "}
                            <span className="text-slate-400">·</span>{" "}
                            <span className="font-medium">
                              {row.borrower.name}
                            </span>
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                            <CalendarClock
                              aria-hidden="true"
                              className="size-3.5 shrink-0 text-slate-400"
                            />
                            <span>
                              {scheduleLabel}: {scheduleTime} WIB
                            </span>
                          </p>
                        </div>
                        {href ? (
                          <ArrowRight
                            aria-hidden="true"
                            className="size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-primary-800 motion-reduce:transition-none"
                          />
                        ) : null}
                      </div>
                    );

                    return (
                      <li key={row.id} className="py-2 first:pt-0 last:pb-0">
                        {href ? (
                          <Link
                            href={href}
                            className="group block rounded-lg px-2.5 py-2 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-primary-700"
                          >
                            {content}
                          </Link>
                        ) : (
                          <div className="px-2.5 py-2">{content}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
