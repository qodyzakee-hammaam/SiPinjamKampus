import { PackageOpen } from "lucide-react";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <PackageOpen
        aria-hidden="true"
        className="mb-8 size-12 text-emerald-800"
      />
      <p className="mb-2 text-sm font-semibold text-emerald-800">
        Layanan fasilitas kampus
      </p>
      <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
        SiPinjam Kampus
      </h1>
      <p className="mt-5 max-w-prose text-lg leading-relaxed text-slate-700">
        Peminjaman proyektor, perlengkapan acara, dan peralatan bersama untuk
        mahasiswa, dosen, serta staf kampus.
      </p>
      <p className="mt-10 border-l-2 border-emerald-700 pl-4">
        Layanan sedang disiapkan. Pengajuan daring belum dibuka.
      </p>
    </main>
  );
}
