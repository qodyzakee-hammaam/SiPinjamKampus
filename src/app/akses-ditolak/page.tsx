import Link from "next/link";

export default function AccessDeniedPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-20">
      <p className="text-sm font-semibold text-red-800">403 · Akses ditolak</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">
        Anda tidak memiliki izin membuka halaman ini
      </h1>
      <p className="mt-3 text-slate-700">
        Halaman yang Anda buka hanya tersedia untuk peran tertentu di SiPinjam
        Kampus.
      </p>
      <Link href="/katalog" className="btn btn-primary mt-6 w-fit">
        Kembali ke katalog
      </Link>
    </main>
  );
}
