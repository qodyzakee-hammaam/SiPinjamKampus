"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { FileUploadField } from "@/components/file-upload-field";
import { GlideSelect } from "@/components/ui/glide-select";
import { notifyRealtimeMutation } from "@/lib/realtime-client";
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
    notifyRealtimeMutation(["loans", "admin"]);
    router.push(`/peminjaman-saya/${result.data}`);
  }
  return (
    <form
      onSubmit={handleSubmit(submit)}
      className="my-6 grid max-w-2xl gap-4 rounded-xl border border-slate-200 bg-white p-5"
    >
      <fieldset className="grid gap-3">
        <legend className="text-xl font-semibold">Keranjang barang</legend>
        <div className="grid gap-1.5">
          <label
            htmlFor="booking-item-picker"
            className="text-sm font-medium text-slate-900"
          >
            Pilih barang
          </label>
          <GlideSelect
            id="booking-item-picker"
            ariaLabel="Pilih barang"
            value={selected}
            onChange={(nextValue) => setSelected(nextValue)}
            placeholder="Pilih dari katalog"
            options={inventory
              .filter((i) => !cart.some((c) => c.itemId === i.id))
              .map((i) => ({
                value: i.id,
                label: i.name,
                tag: i.category.name,
              }))}
          />
        </div>
        <button
          type="button"
          className="btn btn-outline justify-self-start"
          disabled={!selected}
          onClick={() => {
            setCart([...cart, { itemId: selected, quantity: 1 }]);
            setSelected("");
          }}
        >
          <Plus aria-hidden="true" className="size-4" />
          <span>Tambah barang</span>
        </button>
        {cart.length === 0 && (
          <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3 text-sm text-slate-600">
            Keranjang masih kosong.
          </p>
        )}
        {cart.map((line) => {
          const item = inventory.find((i) => i.id === line.itemId);
          if (!item)
            return (
              <div
                key={line.itemId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5"
              >
                <p className="text-sm font-medium text-amber-900">
                  Barang tidak aktif atau sudah dihapus.
                </p>
                <button
                  type="button"
                  className="btn btn-danger btn-sm shrink-0"
                  onClick={() =>
                    setCart(cart.filter((c) => c.itemId !== line.itemId))
                  }
                >
                  <Trash2 aria-hidden="true" className="size-3.5" />
                  <span>Hapus dari keranjang</span>
                </button>
              </div>
            );
          return (
            <div
              key={line.itemId}
              className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4 shadow-2xs transition-colors hover:border-slate-300"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <b className="block text-base font-semibold text-slate-900">
                    {item.name}
                  </b>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {item.category.name} · Maks. {item.category.maxQuantity}{" "}
                    unit per kategori, {item.category.maxDurationDays} hari
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Hapus ${item.name}`}
                  title={`Hapus ${item.name} dari keranjang`}
                  className="btn btn-danger btn-sm shrink-0"
                  onClick={() =>
                    setCart(cart.filter((c) => c.itemId !== line.itemId))
                  }
                >
                  <Trash2 aria-hidden="true" className="size-3.5" />
                  <span>Hapus</span>
                </button>
              </div>
              <label className="block text-sm font-medium text-slate-800">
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
          helperText="Unggah surat kegiatan dalam format PDF, maksimal 4 MB."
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
      <button disabled={isSubmitting} className="btn btn-primary">
        {isSubmitting
          ? "Mengirim…"
          : draft
            ? "Ajukan ulang"
            : "Kirim pengajuan"}
      </button>
    </form>
  );
}
