"use client";
export function PrintReceipt() {
  return (
    <button
      type="button"
      className="w-fit rounded-md bg-primary-800 px-4 py-2 text-white print:hidden"
      onClick={() => window.print()}
    >
      Cetak / Simpan PDF
    </button>
  );
}
