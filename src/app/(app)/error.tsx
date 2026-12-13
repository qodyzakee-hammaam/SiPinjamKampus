"use client";

export default function WorkspaceError({ retry }: { retry: () => void }) {
  return (
    <section className="grid gap-3" role="alert">
      <h1 className="text-2xl font-bold">Data belum dapat dimuat</h1>
      <p>Silakan coba lagi atau pilih halaman lain dari menu.</p>
      <button
        className="w-fit rounded bg-primary-800 px-4 py-2 text-white"
        onClick={retry}
      >
        Muat ulang data
      </button>
    </section>
  );
}
