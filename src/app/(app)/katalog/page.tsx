import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Boxes,
  CalendarDays,
  MapPin,
  PlusCircle,
  RotateCcw,
  Search,
} from "lucide-react";
import { GlideSelect } from "@/components/ui/glide-select";
import { requireRole } from "@/lib/auth/session";
import { parseWibMinute, wibMinute } from "@/lib/catalog-dates";
import { listCatalog } from "@/server/services/availability-service";
import { listCategories } from "@/server/services/category-service";

const control =
  "mt-1.5 block min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-2xs transition-colors focus:border-primary-700 focus:outline-2 focus:outline-primary-700";

export default async function CatalogPage({
  searchParams,
}: PageProps<"/katalog">) {
  await requireRole();
  const params = await searchParams;
  const text = (name: string) =>
    typeof params[name] === "string" ? params[name] : "";
  const query = text("q");
  const selectedCategory = text("category");
  const selectedAvailability = text("availability");
  const today = wibMinute(new Date()).slice(0, 10);
  const start = text("from") || `${today}T00:00`;
  const from = parseWibMinute(start);
  const end = text("to") || (from ? wibMinute(new Date(+from + 86400000)) : "");
  const to = parseWibMinute(end);
  const valid = Boolean(from && to && from < to);
  const hasFilters = Boolean(
    query ||
    selectedCategory ||
    selectedAvailability ||
    text("from") ||
    text("to"),
  );

  const [categories, items] = await Promise.all([
    listCategories(),
    valid && from && to
      ? listCatalog(from, to, query, selectedCategory, selectedAvailability)
      : [],
  ]);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Katalog
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Lihat jumlah unit yang tersedia sepanjang jadwal peminjaman, lalu
            klik nama barang untuk melihat kalender ketersediaan.
          </p>
        </div>
        {valid ? (
          <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 tabular-nums">
            {items.length} barang
          </span>
        ) : null}
      </div>

      <form
        action="/katalog"
        className="grid grid-cols-1 gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 sm:p-5 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3"
      >
        <label className="min-w-0 text-sm font-medium text-slate-800">
          Cari barang
          <input
            name="q"
            type="search"
            placeholder="Contoh: Proyektor, Laptop…"
            className={control}
            defaultValue={query}
          />
        </label>
        <div className="min-w-0 text-sm font-medium text-slate-800">
          <label htmlFor="catalog-category" className="block">
            Kategori
          </label>
          <GlideSelect
            key={`category-${selectedCategory}`}
            id="catalog-category"
            name="category"
            ariaLabel="Kategori"
            defaultValue={selectedCategory}
            placeholder="Semua kategori"
            className="mt-1.5"
            options={[
              { value: "", label: "Semua kategori" },
              ...categories.map((c) => ({
                value: c.id,
                label: c.name,
                tag: `Maks. ${c.maxDurationDays}h`,
              })),
            ]}
          />
        </div>
        <div className="min-w-0 text-sm font-medium text-slate-800">
          <label htmlFor="catalog-availability" className="block">
            Ketersediaan
          </label>
          <GlideSelect
            key={`availability-${selectedAvailability}`}
            id="catalog-availability"
            name="availability"
            ariaLabel="Ketersediaan"
            defaultValue={selectedAvailability}
            placeholder="Semua barang"
            showTags={false}
            className="mt-1.5"
            options={[
              { value: "", label: "Semua barang" },
              { value: "available", label: "Tersedia" },
              { value: "unavailable", label: "Tidak tersedia" },
            ]}
          />
        </div>
        <label className="min-w-0 text-sm font-medium text-slate-800">
          Mulai (WIB)
          <input
            name="from"
            className={control}
            type="datetime-local"
            required
            defaultValue={start}
          />
        </label>
        <label className="min-w-0 text-sm font-medium text-slate-800">
          Selesai (WIB)
          <input
            name="to"
            className={control}
            type="datetime-local"
            required
            defaultValue={end}
          />
        </label>
        <div className="flex items-end gap-2">
          <button type="submit" className="btn btn-primary flex-1">
            <Search aria-hidden="true" className="size-4" />
            <span>Terapkan</span>
          </button>
          {hasFilters ? (
            <Link
              href="/katalog"
              aria-label="Reset filter katalog"
              title="Reset filter"
              className="btn btn-outline shrink-0 px-3"
            >
              <RotateCcw aria-hidden="true" className="size-4" />
            </Link>
          ) : null}
        </div>
      </form>

      {!valid ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-medium text-red-800"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>
            Masukkan rentang yang valid. Waktu selesai harus setelah waktu
            mulai.
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Boxes
            aria-hidden="true"
            className="mx-auto size-10 text-slate-400"
          />
          <p className="mt-3 text-sm font-semibold text-slate-900">
            Tidak ada barang yang sesuai dengan filter.
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Ubah kata kunci, kategori, atau rentang jadwal untuk melihat barang
            lain.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const detailHref = `/katalog/${item.id}?month=${start.slice(0, 7)}`;
            const ratio =
              item.totalStock > 0
                ? Math.min(
                    100,
                    Math.round((item.available / item.totalStock) * 100),
                  )
                : 0;
            const isAvailable = item.available > 0;

            return (
              <article
                key={item.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition duration-150 ease-out hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-md motion-reduce:transition-none"
              >
                <div className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden border-b border-slate-100 bg-slate-50/80">
                  {item.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.photoUrl}
                      alt={`Foto ${item.name}`}
                      className="size-full object-contain p-3 transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:transition-none"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 text-slate-400">
                      <span className="flex size-12 items-center justify-center rounded-xl bg-white shadow-2xs ring-1 ring-slate-200/80">
                        <Boxes aria-hidden="true" className="size-6" />
                      </span>
                      <span className="text-[11px] font-medium">
                        Belum ada foto
                      </span>
                    </div>
                  )}

                  <span className="absolute top-3 left-3 max-w-[55%] truncate rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-slate-700 shadow-2xs ring-1 ring-slate-200/80">
                    {item.category.name}
                  </span>

                  <span
                    className={`absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-2xs ${
                      isAvailable
                        ? "bg-primary-100 text-primary-900"
                        : "bg-red-100 text-red-900"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`size-1.5 rounded-full ${
                        isAvailable ? "bg-primary-700" : "bg-red-700"
                      }`}
                    />
                    {isAvailable ? "Tersedia" : "Habis"}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
                  <h2>
                    <Link
                      href={detailHref}
                      className="group/title flex min-h-11 w-full items-center justify-between gap-2.5 rounded-xl border border-primary-100 bg-primary-50/75 px-3.5 py-2.5 text-left text-base font-bold text-primary-900 transition duration-150 ease-out hover:border-primary-800 hover:bg-primary-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 active:scale-[0.99] motion-reduce:transition-none"
                    >
                      <span className="line-clamp-2 min-w-0 leading-snug">
                        {item.name}
                      </span>
                      <span
                        aria-hidden="true"
                        className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white text-primary-800 shadow-2xs transition-all duration-150 group-hover/title:translate-x-0.5 group-hover/title:-translate-y-0.5 group-hover/title:bg-white/15 group-hover/title:text-white motion-reduce:transition-none"
                      >
                        <ArrowUpRight className="size-4" />
                      </span>
                    </Link>
                  </h2>

                  {item.description ? (
                    <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  ) : null}

                  {item.location ? (
                    <p className="flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin
                        aria-hidden="true"
                        className="size-3.5 shrink-0 text-slate-400"
                      />
                      <span className="truncate">{item.location}</span>
                    </p>
                  ) : null}

                  <div className="mt-auto grid gap-3 border-t border-slate-100 pt-3">
                    <div className="grid gap-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <p className="font-semibold text-slate-800 tabular-nums">
                          {item.available} dari {item.totalStock} unit tersedia
                        </p>
                        <span className="text-slate-500 tabular-nums">
                          Maks. {item.category.maxDurationDays} hari
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
                      >
                        <div
                          className={`h-full rounded-full transition-all ${
                            isAvailable ? "bg-primary-800" : "bg-red-400"
                          }`}
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={detailHref}
                        className="btn btn-outline btn-sm flex-1"
                      >
                        <CalendarDays aria-hidden="true" className="size-3.5" />
                        <span>Kalender</span>
                      </Link>
                      {isAvailable ? (
                        <Link
                          href={`/pengajuan?item=${item.id}`}
                          className="btn btn-primary btn-sm flex-1"
                        >
                          <PlusCircle aria-hidden="true" className="size-3.5" />
                          <span>Ajukan</span>
                        </Link>
                      ) : (
                        <span className="inline-flex min-h-11 flex-1 items-center justify-center rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-500">
                          Stok penuh
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
