import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  Cable,
  ClipboardList,
  Laptop,
  PackageOpen,
  Projector,
  ShieldCheck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "SiPinjam Kampus — Pinjam peralatan kampus",
  description:
    "Ajukan peminjaman proyektor, laptop, kursi lipat, dan peralatan kampus lain dengan alur persetujuan yang jelas.",
};

const catalogPreview = [
  {
    name: "Proyektor",
    category: "Audio/Visual",
    stock: "2 tersedia",
    Icon: Projector,
  },
  {
    name: "Laptop",
    category: "Elektronik",
    stock: "1 tersedia",
    Icon: Laptop,
  },
  {
    name: "Kursi lipat",
    category: "Perlengkapan Acara",
    stock: "18 tersedia",
    Icon: PackageOpen,
  },
  {
    name: "Kabel roll",
    category: "Peralatan Umum",
    stock: "5 tersedia",
    Icon: Cable,
  },
];

const steps = [
  {
    title: "Ajukan",
    body: "Pilih barang, jumlah, dan jadwal pengambilan. Dokumen pendukung diunggah bila kategorinya meminta.",
    Icon: ClipboardList,
  },
  {
    title: "Disetujui",
    body: "Penyetuju memeriksa tujuan dan jadwal. Status pengajuan terlihat jelas di halaman peminjamanmu.",
    Icon: ShieldCheck,
  },
  {
    title: "Ambil dan kembalikan",
    body: "Petugas mencatat serah terima beserta kondisi barang. Bukti peminjaman bisa dicetak atau disimpan.",
    Icon: CalendarCheck2,
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2 text-primary-800">
          <PackageOpen aria-hidden="true" className="size-6" />
          <span className="font-bold">SiPinjam Kampus</span>
        </Link>
        <Link href="/login" className="btn btn-outline btn-sm">
          Masuk
        </Link>
      </header>

      <main>
        <section className="flex min-h-[calc(100svh-4.75rem)] items-center border-b border-primary-100 bg-linear-to-b from-primary-50/70 to-white">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[1.02fr_1fr] lg:items-center lg:gap-14 lg:py-16">
            <div className="landing-enter min-w-0">
              <p className="text-sm font-semibold tracking-wide text-primary-800 uppercase">
                Layanan fasilitas kampus
              </p>
              <h1 className="mt-4 max-w-xl text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
                Pinjam peralatan kampus tanpa antre di ruang sarana.
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-700">
                Ajukan proyektor, laptop, kursi lipat, atau kabel roll untuk
                kegiatanmu. Petugas memeriksa, kamu mengambil, lalu
                mengembalikannya tepat waktu.
              </p>
              <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-700">
                <div className="flex items-center gap-2">
                  <dt className="font-semibold text-slate-900">4</dt>
                  <dd>kategori barang</dd>
                </div>
                <div className="flex items-center gap-2">
                  <dt className="font-semibold text-slate-900">15</dt>
                  <dd>contoh barang siap pinjam</dd>
                </div>
                <div className="flex items-center gap-2">
                  <dt className="font-semibold text-slate-900">1</dt>
                  <dd>alur persetujuan</dd>
                </div>
              </dl>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/daftar" className="btn btn-primary">
                  Daftar dengan email kampus
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
                <Link href="/login" className="btn btn-outline">
                  Sudah punya akun
                </Link>
              </div>
              <p className="mt-4 text-sm text-slate-600">
                Hanya email @paramadina.ac.id yang dapat mendaftar.
              </p>
            </div>

            <div
              className="landing-enter landing-enter-delay min-w-0"
              aria-hidden="true"
            >
              <div className="rounded-2xl border border-primary-100 bg-white p-4 shadow-xl shadow-primary-900/10 sm:p-5">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <PackageOpen className="size-4 text-primary-800" />
                    Katalog barang
                  </div>
                  <span className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-800">
                    Jadwal aktif
                  </span>
                </div>
                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  Pengambilan 14 Des 2026 · 09.00–12.00 WIB
                </div>
                <ul className="mt-3 grid gap-2">
                  {catalogPreview.map(({ name, category, stock, Icon }) => (
                    <li
                      key={name}
                      className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-3 transition duration-150 hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-sm"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-800">
                        <Icon className="size-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-slate-900">
                          {name}
                        </span>
                        <span className="block truncate text-xs text-slate-600">
                          {category}
                        </span>
                      </span>
                      <span className="ml-auto shrink-0 rounded-full bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-800">
                        {stock}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-primary-800 px-3.5 py-2.5 text-sm font-semibold text-white">
                  <span>Ajukan 2 barang</span>
                  <ArrowRight className="size-4" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wide text-primary-800 uppercase">
              Alur peminjaman
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Tiga langkah, dari pengajuan sampai bukti serah terima.
            </h2>
          </div>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map(({ title, body, Icon }, index) => (
              <li
                key={title}
                className="rounded-xl border border-slate-200 bg-white p-5 transition duration-150 hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-primary-50 text-primary-800">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <span className="text-sm font-semibold text-slate-500">
                    Langkah {index + 1}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-950">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {body}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t border-slate-200">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>SiPinjam Kampus · Layanan fasilitas kampus Paramadina</p>
          <Link
            href="/daftar"
            className="font-semibold text-primary-800 underline-offset-4 hover:underline"
          >
            Buat akun peminjam
          </Link>
        </div>
      </footer>
    </div>
  );
}
