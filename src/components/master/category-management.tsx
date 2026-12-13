"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { Edit3, FolderKanban, Plus, Trash2 } from "lucide-react";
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
      requiresApproval: false,
      requiresDocument: false,
    },
  });

  function openCreate() {
    setEditing(null);
    form.reset({
      name: "",
      maxDurationDays: 3,
      maxQuantity: 5,
      requiresApproval: false,
      requiresDocument: false,
    });
    setShowCreate(true);
    setFeedback(null);
  }

  function openEdit(category: ManagedCategory) {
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
      router.refresh();
    });
  }

  const formOpen = showCreate || editing !== null;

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
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-md bg-primary-800 px-3.5 py-2 text-sm font-semibold text-white hover:bg-primary-900"
        >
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

      {formOpen ? (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900">
            {editing
              ? `Ubah Kategori: ${editing.name}`
              : "Tambah Kategori Baru"}
          </h3>
          <form
            onSubmit={form.handleSubmit(submitCategory)}
            className="mt-4 grid gap-4 md:grid-cols-3"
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
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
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
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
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
                <span>Butuh persetujuan penyetuju</span>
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

            <div className="flex gap-3 md:col-span-3">
              <button
                type="submit"
                disabled={isPending}
                className="rounded-md bg-primary-800 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-900 disabled:opacity-60"
              >
                {isPending ? "Menyimpan…" : "Simpan Kategori"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setShowCreate(false);
                }}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </form>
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
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-700">
              <tr>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Maks. Hari</th>
                <th className="px-4 py-3">Maks. Jumlah</th>
                <th className="px-4 py-3">Persetujuan</th>
                <th className="px-4 py-3">Dokumen</th>
                <th className="px-4 py-3">Jumlah Barang</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {cat.name}
                  </td>
                  <td className="px-4 py-3">{cat.maxDurationDays} hari</td>
                  <td className="px-4 py-3">{cat.maxQuantity} unit</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        cat.requiresApproval
                          ? "bg-amber-100 text-amber-900"
                          : "bg-slate-100 text-slate-800"
                      }`}
                    >
                      {cat.requiresApproval ? "Wajib Persetujuan" : "Otomatis"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        cat.requiresDocument
                          ? "bg-primary-100 text-primary-900"
                          : "bg-slate-100 text-slate-800"
                      }`}
                    >
                      {cat.requiresDocument ? "Wajib Dokumen" : "Opsional"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {cat._count.items} barang
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(cat)}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Edit3 aria-hidden="true" className="size-3.5" />
                        <span>Ubah</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat)}
                        disabled={isPending || cat._count.items > 0}
                        title={
                          cat._count.items > 0
                            ? "Kategori masih memiliki barang"
                            : "Hapus kategori"
                        }
                        className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-800 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 aria-hidden="true" className="size-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
