import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Cable,
  CalendarCheck2,
  ClipboardList,
  FileText,
  Laptop,
  PackageOpen,
  Projector,
  ShieldCheck,
} from "lucide-react";
import { LandingFooter } from "@/components/landing-footer";
import { LandingNavbar } from "@/components/landing-navbar";
import { LandingSplitCta } from "@/components/landing-split-cta";

export const metadata: Metadata = {
  title: "SiPinjam Kampus — Pinjam peralatan kampus",
  description:
    "Ajukan peminjaman proyektor, laptop, kursi lipat, dan peralatan kampus lain dengan alur persetujuan yang jelas.",
};

const categories = [
  {
    name: "Elektronik",
    items: "Laptop kerja, adaptor, dan perangkat presentasi",
    duration: "Maks. 3 hari",
    quantity: "Maks. 2 unit",
    document: "Wajib dokumen pendukung",
    Icon: Laptop,
  },
  {
    name: "Audio/Visual",
    items: "Proyektor LCD, mikrofon nirkabel, speaker aktif, dan layar",
    duration: "Maks. 3 hari",
    quantity: "Maks. 3 unit",
    document: "Wajib dokumen pendukung",
    Icon: Projector,
  },
  {
    name: "Perlengkapan Acara",
    items: "Kursi lipat, meja lipat, dan perlengkapan kegiatan mahasiswa",
    duration: "Maks. 5 hari",
    quantity: "Maks. 20 unit",
    document: "Tanpa dokumen tambahan",
    Icon: PackageOpen,
  },
  {
    name: "Peralatan Umum",
    items: "Kabel roll, tripod, dan perlengkapan penunjang operasional",
    duration: "Maks. 2 hari",
    quantity: "Maks. 5 unit",
    document: "Tanpa dokumen tambahan",
    Icon: Cable,
  },
];

const workflowSteps = [
  {
    step: "01",
    title: "Ajukan sesuai jadwal",
    body: "Periksa ketersediaan stok pada tanggal yang dibutuhkan, masukkan barang ke keranjang, lalu unggah dokumen pendukung bila kategorinya meminta.",
    Icon: ClipboardList,
  },
  {
    step: "02",
    title: "Diverifikasi petugas",
    body: "Petugas meninjau tujuan kegiatan dan bentrok jadwal. Kamu menerima notifikasi langsung saat pengajuan disetujui, diminta revisi, atau ditolak.",
    Icon: ShieldCheck,
  },
  {
    step: "03",
    title: "Serah terima & pengembalian",
    body: "Petugas mendokumentasikan kondisi barang dengan foto saat pengambilan dan pengembalian. Bukti serah terima selalu tersedia di menu Peminjaman Saya.",
    Icon: CalendarCheck2,
  },
];

export default function Home() {
  return (
    <div className="flex min-h-svh flex-col bg-linear-to-b from-primary-50/75 via-white to-white text-slate-900">
      <LandingNavbar />

      <main className="flex-1">
        <LandingSplitCta />

        <section
          id="kategori"
          aria-labelledby="kategori-heading"
          className="scroll-mt-24 border-t border-primary-100/80 bg-white py-16 sm:scroll-mt-28 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-wider text-primary-800 uppercase">
                  Kategori & Aturan Peminjaman
                </p>
                <h2
                  id="kategori-heading"
                  className="mt-2.5 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl"
                >
                  Empat kategori peralatan dengan batas durasi dan stok yang
                  transparan.
                </h2>
              </div>
              <Link
                href="/daftar"
                className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary-800 underline-offset-4 hover:text-primary-900 hover:underline"
              >
                <span>Mulai ajukan peminjaman</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>

            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map(
                ({ name, items, duration, quantity, document, Icon }) => (
                  <li
                    key={name}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition duration-150 hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-md hover:shadow-primary-950/5"
                  >
                    <div>
                      <span className="flex size-10 items-center justify-center rounded-xl bg-primary-50 text-primary-800 ring-1 ring-primary-100">
                        <Icon aria-hidden="true" className="size-5" />
                      </span>
                      <h3 className="mt-4 text-base font-bold text-slate-950">
                        {name}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                        {items}
                      </p>
                    </div>

                    <div className="mt-5 grid gap-2 border-t border-slate-100 pt-4 text-xs">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-primary-50 px-2.5 py-1 font-semibold text-primary-800">
                          {duration}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                          {quantity}
                        </span>
                      </div>
                      <p className="flex items-center gap-1.5 text-slate-600">
                        <FileText
                          aria-hidden="true"
                          className="size-3.5 shrink-0 text-primary-700"
                        />
                        <span>{document}</span>
                      </p>
                    </div>
                  </li>
                ),
              )}
            </ul>
          </div>
        </section>

        <section
          id="alur"
          aria-labelledby="alur-heading"
          className="scroll-mt-24 border-t border-primary-100/80 bg-primary-50/45 py-16 sm:scroll-mt-28 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-primary-800 uppercase">
                Alur Peminjaman
              </p>
              <h2
                id="alur-heading"
                className="mt-2.5 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl"
              >
                Tiga tahap dari pengajuan hingga bukti serah terima.
              </h2>
            </div>

            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {workflowSteps.map(({ step, title, body, Icon }) => (
                <li
                  key={step}
                  className="rounded-2xl border border-primary-100 bg-white p-6 shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-md hover:shadow-primary-950/5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-primary-50 text-primary-800 ring-1 ring-primary-100">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <span className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-bold tracking-wider text-primary-800">
                      LANGKAH {step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-slate-950">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
