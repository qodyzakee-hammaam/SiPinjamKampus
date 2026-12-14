"use client";
export function PrintReceipt() {
  return (
    <button
      type="button"
      className="btn btn-primary w-fit print:hidden"
      onClick={() => window.print()}
    >
      Cetak / Simpan PDF
    </button>
  );
}
