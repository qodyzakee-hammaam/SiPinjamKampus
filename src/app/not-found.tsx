import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-screen max-w-xl content-center gap-4 px-6">
      <p>404 · SiPinjam Kampus</p>
      <h1 className="text-3xl font-bold">Halaman tidak ditemukan</h1>
      <p>Periksa alamat halaman atau cari barang melalui katalog.</p>
      <Link
        className="w-fit font-semibold text-primary-800 underline"
        href="/katalog"
      >
        Kembali ke katalog
      </Link>
    </main>
  );
}
