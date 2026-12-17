"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Fragment, useState, useTransition } from "react";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import {
  Boxes,
  Edit3,
  History,
  MapPin,
  Plus,
  Power,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { FileUploadField } from "@/components/file-upload-field";
import { GlideSelect } from "@/components/ui/glide-select";
import {
  editingRowClass,
  InlineEditRow,
} from "@/components/master/inline-edit-row";
import {
  RowActionButton,
  RowActionDivider,
  RowActions,
} from "@/components/ui/row-actions";
import { notifyRealtimeMutation } from "@/lib/realtime-client";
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

const fieldClassName =
  "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-primary-700 focus:outline-2 focus:outline-primary-700";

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
  const selectedCategoryId =
    useWatch({ control: form.control, name: "categoryId" }) ?? "";
  const selectedStatus =
    useWatch({ control: form.control, name: "status" }) ?? "ACTIVE";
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
    if (editingItem?.id === item.id) {
      setEditingItem(null);
      return;
    }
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
    if (adjustingItem?.id === item.id) {
      setAdjustingItem(null);
      return;
    }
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
      notifyRealtimeMutation(["inventory", "admin"]);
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
      notifyRealtimeMutation(["inventory", "admin"]);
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
      notifyRealtimeMutation(["inventory", "admin"]);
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
      notifyRealtimeMutation(["inventory", "admin"]);
      router.refresh();
    });
  }

  const itemFormFields = (
    <form
      onSubmit={form.handleSubmit(submitItem)}
      className="grid gap-4 md:grid-cols-2"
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
          className={fieldClassName}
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
        <GlideSelect
          id="item-category"
          ariaLabel="Kategori"
          value={selectedCategoryId}
          onChange={(nextValue) =>
            form.setValue("categoryId", nextValue, {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
          placeholder="Pilih kategori"
          showTags={false}
          className="mt-1"
          options={categories.map((cat) => ({
            value: cat.id,
            label: cat.name,
          }))}
        />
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
          className={fieldClassName}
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
        <GlideSelect
          id="item-status"
          ariaLabel="Status"
          value={selectedStatus}
          onChange={(nextValue) =>
            form.setValue("status", nextValue as ItemStatus, {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
          showTags={false}
          className="mt-1"
          options={[
            { value: "ACTIVE", label: "Aktif" },
            { value: "INACTIVE", label: "Nonaktif" },
          ]}
        />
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
          className={fieldClassName}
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
          className={`${fieldClassName} read-only:bg-slate-100 read-only:text-slate-600`}
        />
        {editingItem ? (
          <p className="mt-1 text-xs text-slate-500">
            Gunakan tombol Stok untuk mengubah stok rusak beserta alasan audit.
          </p>
        ) : null}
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
          className={fieldClassName}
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
          helperText="Format JPEG, PNG, atau WebP, ukuran maksimal 4 MB."
          value={photoUrl ?? ""}
          onChange={(url) =>
            form.setValue("photoUrl", url, { shouldDirty: true })
          }
        />
      </div>

      <div className="flex flex-wrap gap-3 pt-1 md:col-span-2">
        <button type="submit" disabled={isPending} className="btn btn-primary">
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
          className="btn btn-outline"
        >
          Batal
        </button>
      </div>
    </form>
  );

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
          className="btn btn-primary"
        >
          <Plus aria-hidden="true" className="size-4" />
          <span>Tambah Barang</span>
        </button>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <h2 className="font-semibold text-slate-900">Ekspor peminjaman</h2>
        <p className="mt-1 text-sm text-slate-600">
          Pilih rentang tanggal pengambilan (WIB).
        </p>
        <form
          action="/api/laporan/peminjaman"
          method="get"
          className="mt-3 flex flex-wrap items-end gap-3"
        >
          <label className="grid gap-1 text-sm font-medium text-slate-800">
            Tanggal awal
            <input
              type="date"
              required
              name="from"
              value={exportFrom}
              onChange={(event) => setExportFrom(event.target.value)}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-800">
            Tanggal akhir
            <input
              type="date"
              required
              name="to"
              min={exportFrom}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm font-normal"
            />
          </label>
          <button className="btn btn-primary">Unduh CSV</button>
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

      {showCreateForm ? (
        <section
          aria-labelledby="item-form-title"
          className="inline-edit-enter rounded-xl border border-primary-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2
                id="item-form-title"
                className="text-lg font-semibold text-slate-900"
              >
                Tambah Barang Baru
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Isi detail barang agar tampil pada katalog peminjaman.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              aria-label="Tutup formulir"
              className="flex size-9 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
          {itemFormFields}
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
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold tracking-wide text-slate-600 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3.5">
                  Barang
                </th>
                <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                  Kategori & Lokasi
                </th>
                <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                  Stok Efektif
                </th>
                <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                  Status
                </th>
                <th
                  scope="col"
                  className="px-4 py-3.5 text-right whitespace-nowrap"
                >
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => {
                const effectiveStock = Math.max(
                  0,
                  item.totalStock - item.unavailableStock,
                );
                const isEditing = editingItem?.id === item.id;
                const isAdjusting = adjustingItem?.id === item.id;
                const rowTone = isAdjusting ? "warning" : "primary";

                return (
                  <Fragment key={item.id}>
                    <tr
                      className={`align-middle transition-colors ${editingRowClass(
                        isEditing || isAdjusting,
                        rowTone,
                      )}`}
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-start gap-3">
                          {item.photoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.photoUrl}
                              alt={`Foto ${item.name}`}
                              className="size-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                            />
                          ) : (
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
                              <Boxes aria-hidden="true" className="size-5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">
                              {item.name}
                            </p>
                            {item.description ? (
                              <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500">
                                {item.description}
                              </p>
                            ) : null}
                            <Link
                              href={`/barang/${item.id}/riwayat`}
                              aria-label={`Riwayat peminjaman ${item.name}`}
                              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary-800 hover:text-primary-900 hover:underline"
                            >
                              <History
                                aria-hidden="true"
                                className="size-3.5"
                              />
                              <span>Riwayat peminjaman</span>
                            </Link>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-800">
                          {item.category.name}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                          <MapPin
                            aria-hidden="true"
                            className="size-3.5 shrink-0 text-slate-400"
                          />
                          <span>{item.location ?? "-"}</span>
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap tabular-nums">
                        <span className="font-semibold text-slate-900">
                          {effectiveStock}
                        </span>{" "}
                        <span className="text-xs text-slate-600">
                          / {item.totalStock} total ({item.unavailableStock}{" "}
                          rusak)
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            item.status === "ACTIVE"
                              ? "bg-primary-100 text-primary-900"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`size-1.5 rounded-full ${
                              item.status === "ACTIVE"
                                ? "bg-primary-700"
                                : "bg-slate-500"
                            }`}
                          />
                          {item.status === "ACTIVE" ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <RowActions label={`Aksi untuk ${item.name}`}>
                          <RowActionButton
                            icon={Edit3}
                            label="Ubah"
                            tone="primary"
                            active={isEditing}
                            aria-expanded={isEditing}
                            aria-controls={
                              isEditing ? `edit-item-${item.id}` : undefined
                            }
                            onClick={() => openEdit(item)}
                          />
                          <RowActionButton
                            icon={Wrench}
                            label="Stok"
                            tone="warning"
                            active={isAdjusting}
                            aria-expanded={isAdjusting}
                            aria-controls={
                              isAdjusting ? `adjust-item-${item.id}` : undefined
                            }
                            onClick={() => openAdjust(item)}
                          />
                          <RowActionDivider />
                          <RowActionButton
                            icon={Power}
                            label={
                              item.status === "ACTIVE"
                                ? "Nonaktifkan"
                                : "Aktifkan"
                            }
                            showLabel="never"
                            title={
                              item.status === "ACTIVE"
                                ? "Nonaktifkan barang"
                                : "Aktifkan barang"
                            }
                            disabled={isPending}
                            onClick={() => handleToggleStatus(item)}
                          />
                          <RowActionButton
                            icon={Trash2}
                            label="Hapus"
                            tone="danger"
                            showLabel="never"
                            title={
                              item._count.loanItems > 0
                                ? "Nonaktifkan (barang memiliki riwayat peminjaman)"
                                : "Hapus barang"
                            }
                            disabled={isPending}
                            onClick={() => handleDeleteOrDeactivate(item)}
                          />
                        </RowActions>
                      </td>
                    </tr>

                    {isEditing ? (
                      <InlineEditRow
                        id={`edit-item-${item.id}`}
                        colSpan={5}
                        icon={Edit3}
                        title={`Ubah Barang: ${item.name}`}
                        description="Perubahan tersimpan langsung pada katalog dan dicatat pada log audit."
                        onClose={() => setEditingItem(null)}
                      >
                        {itemFormFields}
                      </InlineEditRow>
                    ) : null}

                    {isAdjusting ? (
                      <InlineEditRow
                        id={`adjust-item-${item.id}`}
                        colSpan={5}
                        icon={Wrench}
                        tone="warning"
                        title={`Sesuaikan Stok Tidak Tersedia: ${item.name}`}
                        description={`Total stok saat ini: ${item.totalStock} unit. Perubahan dicatat pada log audit.`}
                        onClose={() => setAdjustingItem(null)}
                      >
                        <form
                          onSubmit={adjustForm.handleSubmit(
                            submitStockAdjustment,
                          )}
                          className="grid gap-4 md:grid-cols-[12rem_1fr]"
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
                              max={item.totalStock}
                              {...adjustForm.register("unavailableStock")}
                              className={fieldClassName}
                            />
                            {adjustForm.formState.errors.unavailableStock ? (
                              <p className="mt-1 text-xs text-red-700">
                                {
                                  adjustForm.formState.errors.unavailableStock
                                    .message
                                }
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
                              className={fieldClassName}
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
                              className="btn btn-warning"
                            >
                              {isPending ? "Menyimpan…" : "Simpan Penyesuaian"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setAdjustingItem(null)}
                              className="btn btn-outline"
                            >
                              Batal
                            </button>
                          </div>
                        </form>
                      </InlineEditRow>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
