import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  PlusCircle,
} from "lucide-react";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { CatalogMonthFilter } from "@/components/catalog-month-filter";
import { requireRole } from "@/lib/auth/session";
import { parseWibMinute, wibMinute } from "@/lib/catalog-dates";
import { getCatalogMonth } from "@/server/services/availability-service";

export default async function CatalogDetail({
  params,
  searchParams,
}: PageProps<"/katalog/[id]">) {
  await requireRole();
  const { id } = await params;
  const currentMonth = wibMinute(new Date()).slice(0, 7);
  const { month = currentMonth } = await searchParams;
  if (typeof month !== "string" || !parseWibMinute(`${month}-01T00:00`))
    notFound();
  const calendar = await getCatalogMonth(id, month);
  if (!calendar) notFound();
  const { item, days, previousMonth, nextMonth, from } = calendar;
  const format = (date: Date, options: Intl.DateTimeFormatOptions) =>
    date.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", ...options });
  const offset = (new Date(`${month}-01T00:00:00Z`).getUTCDay() + 6) % 7;

  return (
    <div className="grid gap-6">
      <BackLink href="/katalog">Kembali ke katalog</BackLink>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              {item.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.photoUrl}
                  alt={`Foto ${item.name}`}
                  className="size-full object-contain p-2"
                />
              ) : (
                <Boxes aria-hidden="true" className="size-8 text-slate-400" />
              )}
            </div>

            <div className="min-w-0">
              <span className="inline-flex rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-900">
                {item.category.name}
              </span>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {item.name}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                  <Boxes
                    aria-hidden="true"
                    className="size-4 text-primary-700"
                  />
                  {item.totalStock} unit total
                </span>
                {item.location ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin
                      aria-hidden="true"
                      className="size-4 text-slate-400"
                    />
                    {item.location}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5">
                  <Clock aria-hidden="true" className="size-4 text-slate-400" />
                  Maks. {item.category.maxDurationDays} hari
                </span>
              </div>
              {item.description ? (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              ) : null}
            </div>
          </div>

          <Link
            href={`/pengajuan?item=${encodeURIComponent(item.id)}`}
            className="group btn btn-primary w-full shrink-0 px-5 shadow-sm hover:shadow-md sm:w-auto"
          >
            <PlusCircle aria-hidden="true" className="size-4 shrink-0" />
            <span>Ajukan barang ini</span>
            <ArrowRight
              aria-hidden="true"
              className="size-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 sm:text-xl">
                <CalendarDays
                  aria-hidden="true"
                  className="size-5 shrink-0 text-primary-800"
                />
                <span>{format(from, { month: "long", year: "numeric" })}</span>
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Jumlah unit tersedia sepanjang hari (WIB).
              </p>
            </div>

            <nav
              aria-label="Pilih bulan"
              className="grid grid-cols-2 gap-2 sm:flex sm:items-center"
            >
              {previousMonth ? (
                <Link
                  href={`?month=${previousMonth}`}
                  className="group btn btn-outline btn-sm justify-center gap-1.5 shadow-2xs hover:border-primary-300 hover:bg-primary-50 hover:text-primary-900 hover:shadow-xs"
                >
                  <ChevronLeft
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary-800 transition-transform duration-150 group-hover:-translate-x-0.5 motion-reduce:transition-none"
                  />
                  <span>Bulan sebelumnya</span>
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-400"
                >
                  <ChevronLeft aria-hidden="true" className="size-4 shrink-0" />
                  <span>Bulan sebelumnya</span>
                </span>
              )}

              {nextMonth ? (
                <Link
                  href={`?month=${nextMonth}`}
                  className="group btn btn-outline btn-sm justify-center gap-1.5 shadow-2xs hover:border-primary-300 hover:bg-primary-50 hover:text-primary-900 hover:shadow-xs"
                >
                  <span>Bulan berikutnya</span>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary-800 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
                  />
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-400"
                >
                  <span>Bulan berikutnya</span>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-4 shrink-0"
                  />
                </span>
              )}
            </nav>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
              Lompat ke bulan & tahun
            </span>
            <CatalogMonthFilter
              selectedMonth={month}
              currentMonth={currentMonth}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-3 rounded border border-primary-200 bg-primary-50"
            />
            Tersedia
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-3 rounded border border-slate-200 bg-slate-100"
            />
            Penuh / tidak tersedia
          </span>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1.5 text-center sm:gap-2">
          {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
            <span
              key={d}
              className="pb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase"
            >
              {d}
            </span>
          ))}
          {days.map(({ date, available }, i) => (
            <div
              key={+date}
              role="group"
              aria-label={`${format(date, { day: "numeric", month: "long" })}: ${available} unit tersedia`}
              style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
              className={`rounded-lg border px-1 py-2 text-xs transition-colors sm:p-2.5 sm:text-sm ${
                available
                  ? "border-primary-200/80 bg-primary-50/70 text-slate-900 hover:border-primary-300 hover:bg-primary-50"
                  : "border-slate-200 bg-slate-100/80 text-slate-500"
              }`}
            >
              <b className="block font-bold tabular-nums">{i + 1}</b>
              <span
                className={`mt-0.5 block text-[11px] font-medium tabular-nums sm:text-xs ${
                  available ? "text-primary-900" : "text-slate-500"
                }`}
              >
                {available} <span className="hidden sm:inline">unit</span>
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
