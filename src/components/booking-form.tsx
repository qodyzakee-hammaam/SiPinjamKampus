"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { FileUploadField } from "@/components/file-upload-field";
import { loanSchema } from "@/lib/validators/loan";
import { submitLoanAction } from "@/server/actions/booking";
import type { listBookableItems } from "@/server/services/booking-service";

const control =
  "mt-1 block w-full rounded border border-slate-300 bg-white p-2";
type Fields = {
  purpose: string;
  eventName: string;
  contactPhone: string;
  pickupAt: string;
  dueAt: string;
};
type Draft = Fields & {
  id: string;
  version: string;
  items: { itemId: string; quantity: number }[];
  documentUrl: string;
};
export function BookingForm({
  inventory,
  initialId,
  draft,
}: {
  inventory: Awaited<ReturnType<typeof listBookableItems>>;
  initialId?: string;
  draft?: Draft;
}) {
  const router = useRouter();
  const [cart, setCart] = useState(
    draft?.items ??
      (initialId && inventory.some((i) => i.id === initialId)
        ? [{ itemId: initialId, quantity: 1 }]
        : []),
  );
  const [selected, setSelected] = useState("");
  const [documentUrl, setDocumentUrl] = useState(draft?.documentUrl ?? "");
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<Fields>({ defaultValues: draft });
  const needsDocument = inventory.some(
    (i) => i.category.requiresDocument && cart.some((c) => c.itemId === i.id),
  );
  async function submit(fields: Fields) {
    setError("");
    const input = {
      ...fields,
      items: cart,
      documentUrl: needsDocument ? documentUrl : "",
    };
    const parsed = loanSchema.safeParse(input);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    if (needsDocument && !documentUrl)
      return setError("Unggah dokumen pendukung terlebih dahulu.");
    const result = await submitLoanAction(
      input,
      draft && { id: draft.id, version: draft.version },
    );
    if (!result.ok) return setError(result.error.message);
    router.push(`/peminjaman-saya/${result.data}`);
  }
  return (
    <form
      onSubmit={handleSubmit(submit)}
      className="my-6 grid max-w-2xl gap-4 rounded-xl border border-slate-200 bg-white p-5"
    >
      <fieldset className="grid gap-3">
        <legend className="text-xl font-semibold">Keranjang barang</legend>
        <label>
          Pilih barang
          <select
            className={control}
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            <option value="">Pilih dari katalog</option>
            {inventory
              .filter((i) => !cart.some((c) => c.itemId === i.id))
              .map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
          </select>
        </label>
        <button
          type="button"
          className="justify-self-start rounded border px-3 py-2 disabled:opacity-50"
          disabled={!selected}
          onClick={() => {
            setCart([...cart, { itemId: selected, quantity: 1 }]);
            setSelected("");
          }}
        >
          Tambah barang
        </button>
        {cart.length === 0 && (
          <p className="text-sm text-slate-600">Keranjang masih kosong.</p>
        )}
        {cart.map((line) => {
          const item = inventory.find((i) => i.id === line.itemId);
          if (!item)
            return (
              <p key={line.itemId}>
                Barang tidak aktif.{" "}
                <button
                  type="button"
                  className="underline"
                  onClick={() =>
                    setCart(cart.filter((c) => c.itemId !== line.itemId))
                  }
                >
                  Hapus dari keranjang
                </button>
              </p>
            );
          return (
            <div
              key={line.itemId}
              className="rounded border border-slate-200 p-3"
            >
              <b>{item.name}</b>
              <p className="text-sm">
                {item.category.name} · Maks. {item.category.maxQuantity} unit
                per kategori, {item.category.maxDurationDays} hari
              </p>
              <label>
                Jumlah {item.name}
                <input
                  type="number"
                  min={1}
                  required
                  className={control}
                  value={line.quantity || ""}
                  onChange={(e) =>
                    setCart(
                      cart.map((c) =>
                        c.itemId === line.itemId
                          ? { ...c, quantity: Number(e.target.value) }
                          : c,
                      ),
                    )
                  }
                />
              </label>
              <button
                type="button"
                className="mt-2 text-red-800 underline"
                onClick={() =>
                  setCart(cart.filter((c) => c.itemId !== line.itemId))
                }
              >
                Hapus {item.name}
              </button>
            </div>
          );
        })}
      </fieldset>
      <label>
        Waktu pengambilan (WIB)
        <input
          required
          type="datetime-local"
          defaultValue={draft?.pickupAt}
          className={control}
          {...register("pickupAt")}
        />
      </label>
      <label>
        Waktu kembali (WIB)
        <input
          required
          type="datetime-local"
          defaultValue={draft?.dueAt}
          className={control}
          {...register("dueAt")}
        />
      </label>
      <label>
        Tujuan peminjaman
        <textarea
          required
          defaultValue={draft?.purpose}
          className={control}
          {...register("purpose")}
        />
      </label>
      <label>
        Nama kegiatan
        <input
          required
          defaultValue={draft?.eventName}
          className={control}
          {...register("eventName")}
        />
      </label>
      <label>
        Nomor kontak
        <input
          required
          type="tel"
          defaultValue={draft?.contactPhone}
          className={control}
          {...register("contactPhone")}
        />
      </label>
      {needsDocument && (
        <FileUploadField
          id="loan-document"
          scope="loan-document"
          label="Dokumen pendukung"
          helperText="Unggah surat kegiatan dalam format PDF, maksimal 5 MB."
          accept="application/pdf"
          value={documentUrl}
          onChange={setDocumentUrl}
        />
      )}
      {error && (
        <p role="alert" className="text-red-800">
          {error}
        </p>
      )}
      <button
        disabled={isSubmitting}
        className="rounded bg-primary-800 p-2 font-medium text-white"
      >
        {isSubmitting
          ? "Mengirim…"
          : draft
            ? "Ajukan ulang"
            : "Kirim pengajuan"}
      </button>
    </form>
  );
}
