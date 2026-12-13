"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { Boxes, Edit3, Plus, Power, Trash2, Wrench } from "lucide-react";
import { FileUploadField } from "@/components/file-upload-field";
import type { ItemStatus } from "@/generated/prisma/enums";
import {
  itemSchema,
  stockAdjustmentSchema,
  type ItemInput,
  type StockAdjustmentInput,
} from "@/lib/validators/item";
import {
  adjustUnavailableStockAction,
  createItemAction,
  deleteOrDeactivateItemAction,
  toggleItemStatusAction,
  updateItemAction,
} from "@/server/actions/master-data";

export interface CategoryOption {
  id: string;
  name: string;
}

export interface ManagedItem {
  id: string;
  name: string;
  description: string | null;
  photoUrl: string | null;
  location: string | null;
  totalStock: number;
  unavailableStock: number;
  status: ItemStatus;
  categoryId: string;
  category: { id: string; name: string };
  _count: { loanItems: number };
}

interface ItemManagementProps {
  items: ManagedItem[];
  categories: CategoryOption[];
}

export function ItemManagement({ items, categories }: ItemManagementProps) {
  const router = useRouter();
  const [exportFrom, setExportFrom] = useState("");
  const [isPending, startTransition] = useTransition();
  const [editingItem, setEditingItem] = useState<ManagedItem | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [adjustingItem, setAdjustingItem] = useState<ManagedItem | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const form = useForm<ItemInput>({
    resolver: zodResolver(itemSchema) as Resolver<ItemInput>,
    defaultValues: {
      name: "",
      categoryId: categories[0]?.id ?? "",
      description: "",
      photoUrl: "",
      location: "Gudang fasilitas kampus",
      totalStock: 1,
      unavailableStock: 0,
      status: "ACTIVE",
    },
  });

  const photoUrl = useWatch({ control: form.control, name: "photoUrl" });
  const adjustForm = useForm<StockAdjustmentInput>({
    resolver: zodResolver(
      stockAdjustmentSchema,
    ) as Resolver<StockAdjustmentInput>,
    defaultValues: {
      unavailableStock: 0,
      reason: "",
    },
  });

  function openCreate() {
    setEditingItem(null);
    setAdjustingItem(null);
    form.reset({
      name: "",
      categoryId: categories[0]?.id ?? "",
      description: "",
      photoUrl: "",
      location: "Gudang fasilitas kampus",
      totalStock: 1,
      unavailableStock: 0,
      status: "ACTIVE",
    });
    setShowCreateForm(true);
    setFeedback(null);
  }

  function openEdit(item: ManagedItem) {
    setShowCreateForm(false);
    setAdjustingItem(null);
    setEditingItem(item);
    form.reset({
      name: item.name,
      categoryId: item.categoryId,
      description: item.description ?? "",
      photoUrl: item.photoUrl ?? "",
      location: item.location ?? "",
      totalStock: item.totalStock,
      unavailableStock: item.unavailableStock,
      status: item.status,
    });
    setFeedback(null);
  }

  function openAdjust(item: ManagedItem) {
    setShowCreateForm(false);
    setEditingItem(null);
    setAdjustingItem(item);
    adjustForm.reset({
      unavailableStock: item.unavailableStock,
      reason: "",
    });
    setFeedback(null);
  }

  function submitItem(values: ItemInput) {
    setFeedback(null);
    startTransition(async () => {
      const result = editingItem
        ? await updateItemAction(editingItem.id, values)
        : await createItemAction(values);

      if (!result.ok) {
        if (result.error.fieldErrors) {
          for (const [field, messages] of Object.entries(
            result.error.fieldErrors,
          )) {
            if (messages[0]) {
              form.setError(field as keyof ItemInput, {
                message: messages[0],
              });
            }
          }
        }
        setFeedback({ type: "error", text: result.error.message });
        return;
      }

      setFeedback({
        type: "success",
        text: editingItem
          ? "Data barang berhasil diperbarui."
          : "Barang baru berhasil ditambahkan.",
      });
      setEditingItem(null);
      setShowCreateForm(false);
      router.refresh();
    });
  }

  function submitStockAdjustment(values: StockAdjustmentInput) {
    if (!adjustingItem) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await adjustUnavailableStockAction(
        adjustingItem.id,
        values,
      );
      if (!result.ok) {
        if (result.error.fieldErrors) {
          for (const [field, messages] of Object.entries(
            result.error.fieldErrors,
          )) {
            if (messages[0]) {
              adjustForm.setError(field as keyof StockAdjustmentInput, {
                message: messages[0],
              });
            }
          }
        }
        setFeedback({ type: "error", text: result.error.message });
        return;
      }
      setFeedback({
        type: "success",
        text: `Stok tidak tersedia untuk "${adjustingItem.name}" diperbarui menjadi ${result.data.unavailableStock} unit.`,
      });
      setAdjustingItem(null);
      router.refresh();
    });
  }

  function handleToggleStatus(item: ManagedItem) {
    const nextStatus: ItemStatus =
      item.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    setFeedback(null);
    startTransition(async () => {
      const result = await toggleItemStatusAction(item.id, nextStatus);
      if (!result.ok) {
        setFeedback({ type: "error", text: result.error.message });
        return;
      }
      setFeedback({
        type: "success",
        text:
          nextStatus === "ACTIVE"
            ? `Barang "${item.name}" diaktifkan kembali.`
            : `Barang "${item.name}" dinonaktifkan.`,
      });
      router.refresh();
    });
  }

  function handleDeleteOrDeactivate(item: ManagedItem) {
    setFeedback(null);
    startTransition(async () => {
      const result = await deleteOrDeactivateItemAction(item.id);
      if (!result.ok) {
        setFeedback({ type: "error", text: result.error.message });
        return;
      }
      setFeedback({
        type: "success",
        text: result.data.deactivated
          ? `Barang "${item.name}" memiliki riwayat peminjaman sehingga dinonaktifkan.`
          : `Barang "${item.name}" dihapus permanen.`,
      });
      router.refresh();
    });
  }

  const formOpen = showCreateForm || editingItem !== null;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kelola Barang</h1>
          <p className="mt-1 text-sm text-slate-600">
            Tambah, ubah, unggah foto, dan sesuaikan stok barang fasilitas
            kampus.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={categories.length === 0}
          className="inline-flex items-center gap-2 rounded-md bg-primary-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-900 disabled:opacity-50"
        >
          <Plus aria-hidden="true" className="size-4" />
          <span>Tambah Barang</span>
        </button>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="font-semibold">Ekspor peminjaman</h2>
        <p className="mt-1 text-sm">Pilih rentang tanggal pengambilan (WIB).</p>
        <form
          action="/api/laporan/peminjaman"
          method="get"
          className="mt-3 flex flex-wrap items-end gap-3"
        >
          <label className="grid gap-1 text-sm">
            Tanggal awal
            <input
              type="date"
              required
              name="from"
              value={exportFrom}
              onChange={(event) => setExportFrom(event.target.value)}
              className="rounded-md border px-3 py-2"
            />
          </label>
          <label className="grid gap-1 text-sm">
            Tanggal akhir
            <input
              type="date"
              required
              name="to"
              min={exportFrom}
              className="rounded-md border px-3 py-2"
            />
          </label>
          <button className="rounded-md bg-primary-800 px-4 py-2 text-sm font-semibold text-white">
            Unduh CSV
          </button>
        </form>
      </section>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`rounded-lg border px-4 py-3 text-sm font-medium ${
            feedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-primary-200 bg-primary-50 text-primary-900"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {formOpen ? (
        <section
          aria-labelledby="item-form-title"
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <h2
            id="item-form-title"
            className="text-lg font-semibold text-slate-900"
          >
            {editingItem
              ? `Ubah Barang: ${editingItem.name}`
              : "Tambah Barang Baru"}
          </h2>
          <form
            onSubmit={form.handleSubmit(submitItem)}
            className="mt-4 grid gap-4 md:grid-cols-2"
            noValidate
          >
            <div>
              <label
                htmlFor="item-name"
                className="block text-sm font-medium text-slate-900"
              >
                Nama barang
              </label>
              <input
                id="item-name"
                type="text"
                {...form.register("name")}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              {form.formState.errors.name ? (
                <p className="mt-1 text-xs text-red-700">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="item-category"
                className="block text-sm font-medium text-slate-900"
              >
                Kategori
              </label>
              <select
                id="item-category"
                {...form.register("categoryId")}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {form.formState.errors.categoryId ? (
                <p className="mt-1 text-xs text-red-700">
                  {form.formState.errors.categoryId.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="item-location"
                className="block text-sm font-medium text-slate-900"
              >
                Lokasi penyimpanan
              </label>
              <input
                id="item-location"
                type="text"
                {...form.register("location")}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              {form.formState.errors.location ? (
                <p className="mt-1 text-xs text-red-700">
                  {form.formState.errors.location.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="item-status"
                className="block text-sm font-medium text-slate-900"
              >
                Status
              </label>
              <select
                id="item-status"
                {...form.register("status")}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="ACTIVE">Aktif</option>
                <option value="INACTIVE">Nonaktif</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="item-total-stock"
                className="block text-sm font-medium text-slate-900"
              >
                Total stok
              </label>
              <input
                id="item-total-stock"
                type="number"
                min={0}
                {...form.register("totalStock")}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              {form.formState.errors.totalStock ? (
                <p className="mt-1 text-xs text-red-700">
                  {form.formState.errors.totalStock.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="item-unavailable-stock"
                className="block text-sm font-medium text-slate-900"
              >
                Stok rusak / perbaikan
              </label>
              <input
                id="item-unavailable-stock"
                readOnly={Boolean(editingItem)}
                type="number"
                min={0}
                {...form.register("unavailableStock")}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              {form.formState.errors.unavailableStock ? (
                <p className="mt-1 text-xs text-red-700">
                  {form.formState.errors.unavailableStock.message}
                </p>
              ) : null}
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="item-description"
                className="block text-sm font-medium text-slate-900"
              >
                Deskripsi barang
              </label>
              <textarea
                id="item-description"
                rows={3}
                {...form.register("description")}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              {form.formState.errors.description ? (
                <p className="mt-1 text-xs text-red-700">
                  {form.formState.errors.description.message}
                </p>
              ) : null}
            </div>

            <div className="md:col-span-2">
              <FileUploadField
                id="item-photo-upload"
                label="Foto barang (opsional)"
                scope="item-photo"
                accept="image/jpeg,image/png,image/webp"
                helperText="Format JPEG, PNG, atau WebP, ukuran maksimal 5 MB."
                value={photoUrl ?? ""}
                onChange={(url) =>
                  form.setValue("photoUrl", url, { shouldDirty: true })
                }
              />
            </div>

            <div className="flex flex-wrap gap-3 md:col-span-2">
              <button
                type="submit"
                disabled={isPending}
                className="rounded-md bg-primary-800 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-900 disabled:opacity-60"
              >
                {isPending
                  ? "Menyimpan…"
                  : editingItem
                    ? "Simpan Perubahan"
                    : "Simpan Barang"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setEditingItem(null);
                }}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {adjustingItem ? (
        <section
          aria-labelledby="stock-adjust-title"
          className="rounded-xl border border-amber-300 bg-amber-50/50 p-6"
        >
          <h2
            id="stock-adjust-title"
            className="text-lg font-semibold text-slate-900"
          >
            Sesuaikan Stok Tidak Tersedia: {adjustingItem.name}
          </h2>
          <p className="mt-1 text-sm text-slate-700">
            Total stok saat ini: {adjustingItem.totalStock} unit. Perubahan akan
            dicatat pada log audit.
          </p>
          <form
            onSubmit={adjustForm.handleSubmit(submitStockAdjustment)}
            className="mt-4 grid gap-4 md:grid-cols-[12rem_1fr]"
            noValidate
          >
            <div>
              <label
                htmlFor="adjust-unavailable"
                className="block text-sm font-medium text-slate-900"
              >
                Jumlah tidak tersedia
              </label>
              <input
                id="adjust-unavailable"
                type="number"
                min={0}
                max={adjustingItem.totalStock}
                {...adjustForm.register("unavailableStock")}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              {adjustForm.formState.errors.unavailableStock ? (
                <p className="mt-1 text-xs text-red-700">
                  {adjustForm.formState.errors.unavailableStock.message}
                </p>
              ) : null}
            </div>
            <div>
              <label
                htmlFor="adjust-reason"
                className="block text-sm font-medium text-slate-900"
              >
                Alasan penyesuaian
              </label>
              <input
                id="adjust-reason"
                type="text"
                placeholder="Contoh: 1 unit lampu proyektor mati dalam perbaikan"
                {...adjustForm.register("reason")}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              {adjustForm.formState.errors.reason ? (
                <p className="mt-1 text-xs text-red-700">
                  {adjustForm.formState.errors.reason.message}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-3 md:col-span-2">
              <button
                type="submit"
                disabled={isPending}
                className="rounded-md bg-amber-800 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-900 disabled:opacity-60"
              >
                {isPending ? "Menyimpan…" : "Simpan Penyesuaian"}
              </button>
              <button
                type="button"
                onClick={() => setAdjustingItem(null)}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Boxes
            aria-hidden="true"
            className="mx-auto size-10 text-slate-400"
          />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            Belum ada data barang
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Tambahkan barang fasilitas kampus agar dapat dipinjam pengguna.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-700">
              <tr>
                <th className="px-4 py-3">Barang</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Lokasi</th>
                <th className="px-4 py-3">Stok Efektif</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => {
                const effectiveStock = Math.max(
                  0,
                  item.totalStock - item.unavailableStock,
                );
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {item.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.photoUrl}
                            alt={`Foto ${item.name}`}
                            className="size-10 rounded-md border border-slate-200 object-cover"
                          />
                        ) : (
                          <div className="flex size-10 items-center justify-center rounded-md bg-slate-100 text-slate-500">
                            <Boxes aria-hidden="true" className="size-5" />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-slate-900">
                            {item.name}
                          </p>
                          <Link
                            href={`/barang/${item.id}/riwayat`}
                            aria-label={`Riwayat peminjaman ${item.name}`}
                            className="text-sm text-primary-900 underline"
                          >
                            Riwayat peminjaman
                          </Link>
                          {item.description ? (
                            <p className="max-w-xs truncate text-xs text-slate-600">
                              {item.description}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {item.category.name}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {item.location ?? "-"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-900">
                        {effectiveStock}
                      </span>{" "}
                      <span className="text-xs text-slate-600">
                        / {item.totalStock} total ({item.unavailableStock}{" "}
                        rusak)
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.status === "ACTIVE"
                            ? "bg-primary-100 text-primary-900"
                            : "bg-slate-200 text-slate-800"
                        }`}
                      >
                        {item.status === "ACTIVE" ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Edit3 aria-hidden="true" className="size-3.5" />
                          <span>Ubah</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openAdjust(item)}
                          className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
                        >
                          <Wrench aria-hidden="true" className="size-3.5" />
                          <span>Stok</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(item)}
                          disabled={isPending}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Power aria-hidden="true" className="size-3.5" />
                          <span>
                            {item.status === "ACTIVE"
                              ? "Nonaktifkan"
                              : "Aktifkan"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteOrDeactivate(item)}
                          disabled={isPending}
                          className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-800 hover:bg-red-100"
                        >
                          <Trash2 aria-hidden="true" className="size-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
