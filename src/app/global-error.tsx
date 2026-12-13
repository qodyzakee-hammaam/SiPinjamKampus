"use client";

import "./globals.css";

export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="id">
      <head>
        <title>Gangguan layanan · SiPinjam Kampus</title>
      </head>
      <body>
        <main className="mx-auto grid min-h-screen max-w-xl content-center gap-4 px-6">
          <p>500 · SiPinjam Kampus</p>
          <h1 className="text-3xl font-bold">
            Halaman belum dapat ditampilkan
          </h1>
          <p>Terjadi gangguan saat memuat halaman. Silakan coba lagi.</p>
          <button
            className="w-fit rounded bg-primary-800 px-4 py-2 text-white"
            onClick={retry}
          >
            Coba lagi
          </button>
        </main>
      </body>
    </html>
  );
}
