"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, ImagePlus, Trash2, Upload } from "lucide-react";
import { conditions, conditionNames } from "@/lib/handover";
import { notifyRealtimeMutation } from "@/lib/realtime-client";
import { uploadStorageFile } from "@/lib/storage/client";
import { MAX_UPLOAD_SIZE_BYTES } from "@/lib/storage/config";
import { handoverAction } from "@/server/actions/handover";
import type { HandoverType } from "@/generated/prisma/enums";

const MAX_PHOTOS = 5;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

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
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const previews = useMemo(
    () =>
      selectedFiles.map((file) => ({
        file,
        url: URL.createObjectURL(file),
      })),
    [selectedFiles],
  );

  useEffect(() => {
    return () => {
      for (const preview of previews) {
        URL.revokeObjectURL(preview.url);
      }
    };
  }, [previews]);

  function handleFilesSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const incoming = Array.from(event.target.files ?? []).filter(
      (file) => file.size > 0,
    );
    if (!incoming.length) return;
    setError("");

    const oversized = incoming.find(
      (file) => file.size > MAX_UPLOAD_SIZE_BYTES,
    );
    if (oversized) {
      setError(`Ukuran "${oversized.name}" melebihi batas maksimal 4 MB.`);
      event.target.value = "";
      return;
    }

    setSelectedFiles((prev) => {
      const merged = [...prev, ...incoming];
      if (merged.length > MAX_PHOTOS) {
        setError(`Maksimal ${MAX_PHOTOS} foto kondisi per serah terima.`);
        return merged.slice(0, MAX_PHOTOS);
      }
      return merged;
    });
    event.target.value = "";
  }

  function removeFile(indexToRemove: number) {
    setSelectedFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setError("");
  }

  return (
    <form
      className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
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
          const files =
            selectedFiles.length > 0
              ? selectedFiles
              : data
                  .getAll("photos")
                  .filter(
                    (file): file is File =>
                      file instanceof File && file.size > 0,
                  );
          if (!files.length || files.length > MAX_PHOTOS)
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
          notifyRealtimeMutation(["loans", "inventory", "admin"]);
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
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Catat {type === "CHECKOUT" ? "pengambilan" : "pengembalian"}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Isi jumlah unit untuk setiap kondisi setelah memeriksa barang.
        </p>
      </div>

      {items.map((item) => (
        <fieldset
          key={item.itemId}
          className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
        >
          <legend className="px-1 text-sm font-semibold text-slate-900">
            {item.name} · {item.quantity} unit
          </legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {conditions.map((condition) => (
              <label
                key={condition}
                className="grid gap-1 text-xs font-medium text-slate-700"
              >
                {conditionNames[condition]}
                <input
                  className="block min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-2xs focus:border-primary-700 focus:outline-2 focus:outline-primary-700"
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

      <label className="grid gap-1.5 text-sm font-medium text-slate-900">
        Catatan
        <textarea
          name="notes"
          rows={3}
          placeholder="Opsional: catat kelengkapan atau temuan kondisi barang…"
          className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-2xs focus:border-primary-700 focus:outline-2 focus:outline-primary-700"
          maxLength={2000}
        />
      </label>

      <div className="grid gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="handover-photos"
            className="text-sm font-medium text-slate-900"
          >
            Foto kondisi (1–5 foto, maks. 4 MB per foto)
          </label>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 tabular-nums">
            {selectedFiles.length} / {MAX_PHOTOS} foto
          </span>
        </div>

        <input
          ref={inputRef}
          id="handover-photos"
          name="photos"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={busy || selectedFiles.length >= MAX_PHOTOS}
          onChange={handleFilesSelected}
          className="sr-only"
        />

        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center transition-colors hover:border-primary-300 hover:bg-primary-50/40 sm:flex-row sm:justify-between sm:px-5 sm:py-4 sm:text-left">
          <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-primary-800"
            >
              <Camera className="size-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {selectedFiles.length === 0
                  ? "Unggah bukti foto kondisi barang"
                  : selectedFiles.length >= MAX_PHOTOS
                    ? "Batas maksimal 5 foto tercapai"
                    : "Tambah foto kondisi lainnya"}
              </p>
              <p className="text-xs text-slate-600">
                Format JPEG, PNG, atau WebP · Maks. 4 MB per foto
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={busy || selectedFiles.length >= MAX_PHOTOS}
            onClick={() => inputRef.current?.click()}
            className="btn btn-outline btn-sm w-full shrink-0 sm:w-auto"
          >
            {selectedFiles.length === 0 ? (
              <Upload aria-hidden="true" className="size-4" />
            ) : (
              <ImagePlus aria-hidden="true" className="size-4" />
            )}
            <span>
              {selectedFiles.length === 0 ? "Pilih foto" : "Tambah foto"}
            </span>
          </button>
        </div>

        {previews.length > 0 ? (
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {previews.map((item, index) => (
              <li
                key={`${item.file.name}-${item.file.size}-${index}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.url}
                    alt={`Pratinjau ${item.file.name}`}
                    className="size-11 shrink-0 rounded-lg border border-slate-200 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {item.file.name}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {formatFileSize(item.file.size)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  aria-label={`Hapus foto ${item.file.name}`}
                  title="Hapus foto"
                  onClick={() => removeFile(index)}
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-primary-700 disabled:opacity-40"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
        >
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        className="btn btn-primary w-full sm:w-fit"
        disabled={busy}
      >
        {busy ? "Menyimpan…" : "Simpan dan lihat bukti"}
      </button>
    </form>
  );
}
