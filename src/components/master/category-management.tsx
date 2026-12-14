"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Fragment, useState, useTransition } from "react";
import { useForm, type Resolver } from "react-hook-form";
import {
  CheckCircle2,
  Edit3,
  FileText,
  FolderKanban,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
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
import { categorySchema, type CategoryInput } from "@/lib/validators/category";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "@/server/actions/master-data";

export interface ManagedCategory {
  id: string;
  name: string;
  maxDurationDays: number;
  maxQuantity: number;
  requiresApproval: boolean;
  requiresDocument: boolean;
  _count: { items: number };
}

const fieldClassName =
  "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-primary-700 focus:outline-2 focus:outline-primary-700";

export function CategoryManagement({
  categories,
}: {
  categories: ManagedCategory[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [editing, setEditing] = useState<ManagedCategory | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const form = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema) as Resolver<CategoryInput>,
    defaultValues: {
      name: "",
      maxDurationDays: 3,
      maxQuantity: 5,
      requiresApproval: true,
      requiresDocument: false,
    },
  });

  function openCreate() {
    setEditing(null);
    form.reset({
      name: "",
      maxDurationDays: 3,
      maxQuantity: 5,
      requiresApproval: true,
      requiresDocument: false,
    });
    setShowCreate(true);
    setFeedback(null);
  }

  function openEdit(category: ManagedCategory) {
    if (editing?.id === category.id) {
      setEditing(null);
      return;
    }
    setShowCreate(false);
    setEditing(category);
    form.reset({
      name: category.name,
      maxDurationDays: category.maxDurationDays,
      maxQuantity: category.maxQuantity,
      requiresApproval: category.requiresApproval,
      requiresDocument: category.requiresDocument,
    });
    setFeedback(null);
  }

  function submitCategory(values: CategoryInput) {
    setFeedback(null);
    startTransition(async () => {
      const result = editing
        ? await updateCategoryAction(editing.id, values)
        : await createCategoryAction(values);

      if (!result.ok) {
        if (result.error.fieldErrors) {
          for (const [field, messages] of Object.entries(
            result.error.fieldErrors,
          )) {
            if (messages[0]) {
              form.setError(field as keyof CategoryInput, {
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
        text: editing
          ? "Aturan kategori berhasil diperbarui."
          : "Kategori baru berhasil dibuat.",
      });
      setEditing(null);
      setShowCreate(false);
      notifyRealtimeMutation(["inventory", "admin"]);
      router.refresh();
    });
  }

  function handleDelete(category: ManagedCategory) {
    setFeedback(null);
    startTransition(async () => {
      const result = await deleteCategoryAction(category.id);
      if (!result.ok) {
        setFeedback({ type: "error", text: result.error.message });
        return;
      }
      setFeedback({
        type: "success",
        text: `Kategori "${category.name}" berhasil dihapus.`,
      });
      notifyRealtimeMutation(["inventory", "admin"]);
      router.refresh();
    });
  }

  const categoryFormFields = (
    <form
      onSubmit={form.handleSubmit(submitCategory)}
      className="grid gap-4 md:grid-cols-3"
      noValidate
    >
      <div>
        <label
          htmlFor="category-name"
          className="block text-sm font-medium text-slate-900"
        >
          Nama kategori
        </label>
        <input
          id="category-name"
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
          htmlFor="category-days"
          className="block text-sm font-medium text-slate-900"
        >
          Maksimal durasi (hari)
        </label>
        <input
          id="category-days"
          type="number"
          min={1}
          max={90}
          {...form.register("maxDurationDays")}
          className={fieldClassName}
        />
        {form.formState.errors.maxDurationDays ? (
          <p className="mt-1 text-xs text-red-700">
            {form.formState.errors.maxDurationDays.message}
          </p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="category-qty"
          className="block text-sm font-medium text-slate-900"
        >
          Maksimal jumlah (unit)
        </label>
        <input
          id="category-qty"
          type="number"
          min={1}
          max={500}
          {...form.register("maxQuantity")}
          className={fieldClassName}
        />
        {form.formState.errors.maxQuantity ? (
          <p className="mt-1 text-xs text-red-700">
            {form.formState.errors.maxQuantity.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-6 md:col-span-3">
        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800">
          <input
            type="checkbox"
            {...form.register("requiresApproval")}
            className="size-4 rounded border-slate-300 accent-primary-800"
          />
          <span>Butuh persetujuan petugas</span>
        </label>
        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800">
          <input
            type="checkbox"
            {...form.register("requiresDocument")}
            className="size-4 rounded border-slate-300 accent-primary-800"
          />
          <span>Wajib unggah dokumen pendukung</span>
        </label>
      </div>

      <div className="flex flex-wrap gap-3 md:col-span-3">
        <button type="submit" disabled={isPending} className="btn btn-primary">
          {isPending ? "Menyimpan…" : "Simpan Kategori"}
        </button>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setShowCreate(false);
          }}
          className="btn btn-outline"
        >
          Batal
        </button>
      </div>
    </form>
  );

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Kategori & Aturan Peminjaman
          </h2>
          <p className="text-sm text-slate-600">
            Atur batas durasi, kuota maksimum, kebutuhan persetujuan, dan
            dokumen pendukung.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn btn-primary">
          <Plus aria-hidden="true" className="size-4" />
          <span>Tambah Kategori</span>
        </button>
      </div>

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

      {showCreate ? (
        <section className="inline-edit-enter rounded-xl border border-primary-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Tambah Kategori Baru
              </h3>
              <p className="mt-0.5 text-sm text-slate-600">
                Tentukan batas durasi, jumlah maksimum, dan syarat pengajuan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              aria-label="Tutup formulir"
              className="flex size-9 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
          {categoryFormFields}
        </section>
      ) : null}

      {categories.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <FolderKanban
            aria-hidden="true"
            className="mx-auto size-9 text-slate-400"
          />
          <p className="mt-2 text-sm font-medium text-slate-800">
            Belum ada kategori barang.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full min-w-[42rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold tracking-wide text-slate-600 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3.5">
                  Kategori
                </th>
                <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                  Batas Peminjaman
                </th>
                <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                  Aturan Pengajuan
                </th>
                <th
                  scope="col"
                  className="px-4 py-3.5 text-right whitespace-nowrap"
                >
                  Jumlah Barang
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
              {categories.map((cat) => {
                const isEditing = editing?.id === cat.id;
                return (
                  <Fragment key={cat.id}>
                    <tr
                      className={`align-middle transition-colors ${editingRowClass(
                        isEditing,
                        "primary",
                      )}`}
                    >
                      <td className="px-4 py-3.5 font-semibold whitespace-nowrap text-slate-900">
                        {cat.name}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap tabular-nums">
                        <span className="font-medium text-slate-900">
                          {cat.maxDurationDays} hari
                        </span>
                        <span
                          aria-hidden="true"
                          className="px-1.5 text-slate-300"
                        >
                          ·
                        </span>
                        <span className="text-slate-600">
                          maks. {cat.maxQuantity} unit
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
                              cat.requiresApproval
                                ? "bg-amber-100 text-amber-900"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {cat.requiresApproval ? (
                              <ShieldCheck
                                aria-hidden="true"
                                className="size-3.5"
                              />
                            ) : (
                              <CheckCircle2
                                aria-hidden="true"
                                className="size-3.5"
                              />
                            )}
                            {cat.requiresApproval
                              ? "Butuh persetujuan"
                              : "Tanpa persetujuan"}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
                              cat.requiresDocument
                                ? "bg-primary-100 text-primary-900"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            <FileText aria-hidden="true" className="size-3.5" />
                            {cat.requiresDocument
                              ? "Wajib dokumen"
                              : "Tanpa dokumen"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap tabular-nums">
                        <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                          {cat._count.items} barang
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <RowActions label={`Aksi untuk kategori ${cat.name}`}>
                          <RowActionButton
                            icon={Edit3}
                            label="Ubah"
                            tone="primary"
                            active={isEditing}
                            aria-expanded={isEditing}
                            aria-controls={
                              isEditing ? `edit-category-${cat.id}` : undefined
                            }
                            onClick={() => openEdit(cat)}
                          />
                          <RowActionDivider />
                          <RowActionButton
                            icon={Trash2}
                            label="Hapus"
                            tone="danger"
                            disabled={isPending || cat._count.items > 0}
                            title={
                              cat._count.items > 0
                                ? "Kategori masih memiliki barang"
                                : "Hapus kategori"
                            }
                            onClick={() => handleDelete(cat)}
                          />
                        </RowActions>
                      </td>
                    </tr>

                    {isEditing ? (
                      <InlineEditRow
                        id={`edit-category-${cat.id}`}
                        colSpan={5}
                        heading="h3"
                        icon={Edit3}
                        title={`Ubah Kategori: ${cat.name}`}
                        description="Perubahan aturan berlaku untuk pengajuan peminjaman baru."
                        onClose={() => setEditing(null)}
                      >
                        {categoryFormFields}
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
