import { PackageOpen } from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <PackageOpen
        aria-hidden="true"
        className="mb-8 size-12 text-primary-800"
      />
      <p className="mb-2 text-sm font-semibold text-primary-800">
        Layanan fasilitas kampus
      </p>
      <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
        SiPinjam Kampus
      </h1>
      <p className="mt-5 max-w-prose text-lg leading-relaxed text-slate-700">
        Peminjaman proyektor, perlengkapan acara, dan peralatan bersama untuk
        mahasiswa, dosen, serta staf kampus.
      </p>
      <Link
        href="/login"
        className="mt-8 w-fit rounded bg-primary-800 px-5 py-3 font-semibold text-white"
      >
        Masuk dengan akun kampus
      </Link>
    </main>
  );
}
