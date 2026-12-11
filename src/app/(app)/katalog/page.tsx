import Link from "next/link";
import { requireRole } from "@/lib/auth/session";
import { parseWibMinute, wibMinute } from "@/lib/catalog-dates";
import { listCatalog } from "@/server/services/availability-service";
import { listCategories } from "@/server/services/category-service";

const control =
  "mt-1 block w-full rounded border border-slate-300 bg-white px-2 py-2 text-sm";
export default async function CatalogPage({
  searchParams,
}: PageProps<"/katalog">) {
  await requireRole();
  const params = await searchParams;
  const text = (name: string) =>
    typeof params[name] === "string" ? params[name] : "";
  const today = wibMinute(new Date()).slice(0, 10);
  const start = text("from") || `${today}T00:00`;
  const from = parseWibMinute(start);
  const end = text("to") || (from ? wibMinute(new Date(+from + 86400000)) : "");
  const to = parseWibMinute(end);
  const valid = from && to && from < to;
  const [categories, items] = await Promise.all([
    listCategories(),
    valid
      ? listCatalog(from, to, text("q"), text("category"), text("availability"))
      : [],
  ]);
  return (
    <>
      <h1 className="text-3xl font-bold">Katalog</h1>
      <p className="mt-2 text-slate-700">
        Lihat jumlah unit yang tersedia sepanjang jadwal peminjaman.
      </p>
      <form
        action="/katalog"
        className="my-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <label>
          Cari barang
          <input
            name="q"
            type="search"
            className={control}
            defaultValue={text("q")}
          />
        </label>
        <label>
          Kategori
          <select
            name="category"
            className={control}
            defaultValue={text("category")}
          >
            <option value="">Semua kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Ketersediaan
          <select
            name="availability"
            className={control}
            defaultValue={text("availability")}
          >
            <option value="">Semua barang</option>
            <option value="available">Tersedia</option>
            <option value="unavailable">Tidak tersedia</option>
          </select>
        </label>
        <label>
          Mulai (WIB)
          <input
            name="from"
            className={control}
            type="datetime-local"
            required
            defaultValue={start}
          />
        </label>
        <label>
          Selesai (WIB)
          <input
            name="to"
            className={control}
            type="datetime-local"
            required
            defaultValue={end}
          />
        </label>
        <button className="self-end rounded bg-emerald-800 px-4 py-2 font-semibold text-white">
          Terapkan
        </button>
      </form>
      {!valid ? (
        <p role="alert">
          Masukkan rentang yang valid. Waktu selesai harus setelah waktu mulai.
        </p>
      ) : items.length === 0 ? (
        <p>Tidak ada barang yang sesuai dengan filter.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              {item.photoUrl && ( // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.photoUrl}
                  alt={`Foto ${item.name}`}
                  className="mb-3 h-32 w-full object-contain"
                />
              )}
              <p className="text-sm text-slate-600">{item.category.name}</p>
              <h2 className="text-xl font-semibold">
                <Link
                  className="text-emerald-900 underline"
                  href={`/katalog/${item.id}?month=${start.slice(0, 7)}`}
                >
                  {item.name}
                </Link>
              </h2>
              <p>{item.description}</p>
              <p className="mt-2 font-medium">
                {item.available} dari {item.totalStock} unit tersedia
              </p>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
