import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/session";
import { parseWibMinute, wibMinute } from "@/lib/catalog-dates";
import { getCatalogMonth } from "@/server/services/availability-service";

export default async function CatalogDetail({
  params,
  searchParams,
}: PageProps<"/katalog/[id]">) {
  await requireRole();
  const { id } = await params;
  const { month = wibMinute(new Date()).slice(0, 7) } = await searchParams;
  if (typeof month !== "string" || !parseWibMinute(`${month}-01T00:00`))
    notFound();
  const calendar = await getCatalogMonth(id, month);
  if (!calendar) notFound();
  const { item, days, previousMonth, nextMonth, from } = calendar;
  const format = (date: Date, options: Intl.DateTimeFormatOptions) =>
    date.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", ...options });
  const offset = (new Date(`${month}-01T00:00:00Z`).getUTCDay() + 6) % 7;
  return (
    <>
      <Link href="/katalog" className="text-primary-900 underline">
        Kembali ke katalog
      </Link>
      <h1 className="mt-3 text-3xl font-bold">{item.name}</h1>
      <p>
        {item.category.name} · {item.totalStock} unit
        {item.location && ` · ${item.location}`}
      </p>
      <p>{item.description}</p>
      <Link
        className="text-primary-900 underline"
        href={`/pengajuan?item=${encodeURIComponent(item.id)}`}
      >
        Ajukan barang ini
      </Link>
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-3 sm:p-5">
        <h2 className="text-xl font-semibold">
          {format(from, { month: "long", year: "numeric" })}
        </h2>
        <p>Jumlah unit tersedia sepanjang hari (WIB).</p>
        <nav
          aria-label="Pilih bulan"
          className="my-4 flex justify-between text-primary-900 underline"
        >
          {previousMonth && (
            <Link href={`?month=${previousMonth}`}>Bulan sebelumnya</Link>
          )}
          {nextMonth && (
            <Link href={`?month=${nextMonth}`}>Bulan berikutnya</Link>
          )}
        </nav>
        <div className="grid grid-cols-7 gap-1 text-center text-sm">
          {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
            <span key={d}>{d}</span>
          ))}
          {days.map(({ date, available }, i) => (
            <div
              key={+date}
              role="group"
              aria-label={`${format(date, { day: "numeric", month: "long" })}: ${available} unit tersedia`}
              style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
              className={`rounded border py-2 ${available ? "bg-primary-50" : "bg-slate-100"}`}
            >
              <b>{i + 1}</b>
              <br />
              {available} <span className="hidden sm:inline">unit</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
