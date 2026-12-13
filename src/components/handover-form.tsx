"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { conditions, conditionNames } from "@/lib/handover";
import { uploadStorageFile } from "@/lib/storage/client";
import { handoverAction } from "@/server/actions/handover";
import type { HandoverType } from "@/generated/prisma/enums";

export function HandoverForm({
  loanId,
  type,
  items,
}: {
  loanId: string;
  type: HandoverType;
  items: { itemId: string; name: string; quantity: number }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <form
      className="grid gap-4 rounded-xl border bg-white p-5"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        const data = new FormData(event.currentTarget);
        setBusy(true);
        setError("");
        try {
          const lines = items.flatMap((item) => {
            const counts = conditions
              .map((condition) => ({
                itemId: item.itemId,
                condition,
                quantity: Number(data.get(`${item.itemId}:${condition}`)),
              }))
              .filter((row) => row.quantity > 0);
            if (
              counts.reduce((sum, row) => sum + row.quantity, 0) !==
              item.quantity
            )
              throw new Error(
                `Jumlah kondisi untuk ${item.name} harus ${item.quantity} unit.`,
              );
            return counts;
          });
          const files = data
            .getAll("photos")
            .filter(
              (file): file is File => file instanceof File && file.size > 0,
            );
          if (!files.length || files.length > 5)
            throw new Error("Pilih 1–5 foto kondisi.");
          const photoUrls = await Promise.all(
            files.map((file) => uploadStorageFile(file, "handover-photo")),
          );
          const result = await handoverAction({
            loanId,
            type,
            lines,
            photoUrls,
            notes: data.get("notes"),
          });
          if (!result.ok) throw new Error(result.error.message);
          router.push(`/peminjaman-saya/${loanId}/bukti/${result.data}`);
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal menyimpan serah terima.",
          );
          setBusy(false);
        }
      }}
    >
      <h2 className="text-xl font-semibold">
        Catat {type === "CHECKOUT" ? "pengambilan" : "pengembalian"}
      </h2>
      <p>Isi jumlah unit untuk setiap kondisi setelah memeriksa barang.</p>
      {items.map((item) => (
        <fieldset key={item.itemId}>
          <legend className="font-semibold">
            {item.name} · {item.quantity} unit
          </legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {conditions.map((condition) => (
              <label key={condition}>
                {conditionNames[condition]}
                <input
                  className="block w-full rounded border p-2"
                  type="number"
                  min={0}
                  max={item.quantity}
                  step={1}
                  required
                  name={`${item.itemId}:${condition}`}
                  defaultValue={condition === "GOOD" ? item.quantity : 0}
                />
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <label>
        Catatan
        <textarea
          name="notes"
          className="block w-full rounded border p-2"
          maxLength={2000}
        />
      </label>
      <label>
        Foto kondisi (1–5 foto, maks. 5 MB per foto)
        <input
          className="block w-full p-2"
          name="photos"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          required
        />
      </label>
      {error && (
        <p role="alert" className="text-red-800">
          {error}
        </p>
      )}
      <button
        className="w-fit rounded bg-primary-800 px-4 py-2 text-white"
        disabled={busy}
      >
        {busy ? "Menyimpan…" : "Simpan dan lihat bukti"}
      </button>
    </form>
  );
}
