"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { Edit3, Plus, Power, Users } from "lucide-react";
import type { Role } from "@/generated/prisma/enums";
import { roleNames } from "@/lib/auth/rbac";
import {
  createUserSchema,
  updateUserSchema,
  type CreateUserInput,
  type UpdateUserInput,
} from "@/lib/validators/user";
import {
  createUserAction,
  toggleUserActiveAction,
  updateUserAction,
} from "@/server/actions/master-data";

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  identityNo: string | null;
  organization: string | null;
  role: Role;
  isActive: boolean;
}

export function UserManagement({
  users,
  currentUserId,
}: {
  users: ManagedUser[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [editing, setEditing] = useState<ManagedUser | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const createForm = useForm<CreateUserInput>({
    resolver: zodResolver(createUserSchema) as Resolver<CreateUserInput>,
    defaultValues: {
      name: "",
      email: "",
      password: "",
      identityNo: "",
      organization: "",
      role: "BORROWER",
      isActive: true,
    },
  });

  const editForm = useForm<UpdateUserInput>({
    resolver: zodResolver(updateUserSchema) as Resolver<UpdateUserInput>,
    defaultValues: {
      name: "",
      email: "",
      password: "",
      identityNo: "",
      organization: "",
      role: "BORROWER",
      isActive: true,
    },
  });

  function openCreate() {
    setEditing(null);
    createForm.reset({
      name: "",
      email: "",
      password: "",
      identityNo: "",
      organization: "",
      role: "BORROWER",
      isActive: true,
    });
    setShowCreate(true);
    setFeedback(null);
  }

  function openEdit(user: ManagedUser) {
    setShowCreate(false);
    setEditing(user);
    editForm.reset({
      name: user.name,
      email: user.email,
      password: "",
      identityNo: user.identityNo ?? "",
      organization: user.organization ?? "",
      role: user.role,
      isActive: user.isActive,
    });
    setFeedback(null);
  }

  function submitCreate(values: CreateUserInput) {
    setFeedback(null);
    startTransition(async () => {
      const result = await createUserAction(values);
      if (!result.ok) {
        if (result.error.fieldErrors) {
          for (const [field, messages] of Object.entries(
            result.error.fieldErrors,
          )) {
            if (messages[0]) {
              createForm.setError(field as keyof CreateUserInput, {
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
        text: "Pengguna baru berhasil ditambahkan.",
      });
      setShowCreate(false);
      router.refresh();
    });
  }

  function submitUpdate(values: UpdateUserInput) {
    if (!editing) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await updateUserAction(editing.id, values);
      if (!result.ok) {
        if (result.error.fieldErrors) {
          for (const [field, messages] of Object.entries(
            result.error.fieldErrors,
          )) {
            if (messages[0]) {
              editForm.setError(field as keyof UpdateUserInput, {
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
        text: `Data pengguna "${values.name}" berhasil diperbarui.`,
      });
      setEditing(null);
      router.refresh();
    });
  }

  function handleToggleActive(user: ManagedUser) {
    setFeedback(null);
    startTransition(async () => {
      const result = await toggleUserActiveAction(user.id, !user.isActive);
      if (!result.ok) {
        setFeedback({ type: "error", text: result.error.message });
        return;
      }
      setFeedback({
        type: "success",
        text: result.data.isActive
          ? `Akun ${user.email} diaktifkan.`
          : `Akun ${user.email} dinonaktifkan.`,
      });
      router.refresh();
    });
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Manajemen Pengguna
          </h2>
          <p className="text-sm text-slate-600">
            Kelola akun kampus, peran akses, serta status aktif pengguna.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-md bg-primary-800 px-3.5 py-2 text-sm font-semibold text-white hover:bg-primary-900"
        >
          <Plus aria-hidden="true" className="size-4" />
          <span>Tambah Pengguna</span>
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
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900">
            Tambah Pengguna Baru
          </h3>
          <form
            onSubmit={createForm.handleSubmit(submitCreate)}
            className="mt-4 grid gap-4 md:grid-cols-2"
            noValidate
          >
            <div>
              <label
                htmlFor="create-user-name"
                className="block text-sm font-medium text-slate-900"
              >
                Nama lengkap
              </label>
              <input
                id="create-user-name"
                type="text"
                {...createForm.register("name")}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              {createForm.formState.errors.name ? (
                <p className="mt-1 text-xs text-red-700">
                  {createForm.formState.errors.name.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="create-user-email"
                className="block text-sm font-medium text-slate-900"
              >
                Email kampus
              </label>
              <input
                id="create-user-email"
                type="email"
                {...createForm.register("email")}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              {createForm.formState.errors.email ? (
                <p className="mt-1 text-xs text-red-700">
                  {createForm.formState.errors.email.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="create-user-password"
                className="block text-sm font-medium text-slate-900"
              >
                Kata sandi awal
              </label>
              <input
                id="create-user-password"
                type="password"
                {...createForm.register("password")}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              {createForm.formState.errors.password ? (
                <p className="mt-1 text-xs text-red-700">
                  {createForm.formState.errors.password.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="create-user-role"
                className="block text-sm font-medium text-slate-900"
              >
                Peran
              </label>
              <select
                id="create-user-role"
                {...createForm.register("role")}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {Object.entries(roleNames).map(([roleValue, roleLabel]) => (
                  <option key={roleValue} value={roleValue}>
                    {roleLabel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="create-user-identity"
                className="block text-sm font-medium text-slate-900"
              >
                NIM / NIP (opsional)
              </label>
              <input
                id="create-user-identity"
                type="text"
                {...createForm.register("identityNo")}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="create-user-org"
                className="block text-sm font-medium text-slate-900"
              >
                Unit / Organisasi (opsional)
              </label>
              <input
                id="create-user-org"
                type="text"
                {...createForm.register("organization")}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex gap-3 md:col-span-2">
              <button
                type="submit"
                disabled={isPending}
                className="rounded-md bg-primary-800 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-900 disabled:opacity-60"
              >
                {isPending ? "Menyimpan…" : "Simpan Pengguna"}
              </button>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {editing ? (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900">
            Ubah Pengguna: {editing.name}
          </h3>
          <form
            onSubmit={editForm.handleSubmit(submitUpdate)}
            className="mt-4 grid gap-4 md:grid-cols-2"
            noValidate
          >
            <div>
              <label
                htmlFor="edit-user-name"
                className="block text-sm font-medium text-slate-900"
              >
                Nama lengkap
              </label>
              <input
                id="edit-user-name"
                type="text"
                {...editForm.register("name")}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              {editForm.formState.errors.name ? (
                <p className="mt-1 text-xs text-red-700">
                  {editForm.formState.errors.name.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="edit-user-email"
                className="block text-sm font-medium text-slate-900"
              >
                Email kampus
              </label>
              <input
                id="edit-user-email"
                type="email"
                {...editForm.register("email")}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              {editForm.formState.errors.email ? (
                <p className="mt-1 text-xs text-red-700">
                  {editForm.formState.errors.email.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="edit-user-password"
                className="block text-sm font-medium text-slate-900"
              >
                Kata sandi baru (kosongkan jika tidak diubah)
              </label>
              <input
                id="edit-user-password"
                type="password"
                {...editForm.register("password")}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              {editForm.formState.errors.password ? (
                <p className="mt-1 text-xs text-red-700">
                  {editForm.formState.errors.password.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="edit-user-role"
                className="block text-sm font-medium text-slate-900"
              >
                Peran
              </label>
              <select
                id="edit-user-role"
                {...editForm.register("role")}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {Object.entries(roleNames).map(([roleValue, roleLabel]) => (
                  <option key={roleValue} value={roleValue}>
                    {roleLabel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-user-identity"
                className="block text-sm font-medium text-slate-900"
              >
                NIM / NIP (opsional)
              </label>
              <input
                id="edit-user-identity"
                type="text"
                {...editForm.register("identityNo")}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="edit-user-org"
                className="block text-sm font-medium text-slate-900"
              >
                Unit / Organisasi (opsional)
              </label>
              <input
                id="edit-user-org"
                type="text"
                {...editForm.register("organization")}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800">
                <input
                  type="checkbox"
                  {...editForm.register("isActive")}
                  className="size-4 rounded border-slate-300 accent-primary-800"
                />
                <span>Akun aktif</span>
              </label>
            </div>

            <div className="flex gap-3 md:col-span-2">
              <button
                type="submit"
                disabled={isPending}
                className="rounded-md bg-primary-800 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-900 disabled:opacity-60"
              >
                {isPending ? "Menyimpan…" : "Simpan Perubahan"}
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {users.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <Users aria-hidden="true" className="mx-auto size-9 text-slate-400" />
          <p className="mt-2 text-sm font-medium text-slate-800">
            Belum ada pengguna terdaftar.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-700">
              <tr>
                <th className="px-4 py-3">Pengguna</th>
                <th className="px-4 py-3">NIM / NIP & Unit</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{user.name}</p>
                    <p className="text-xs text-slate-600">{user.email}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    <p>{user.identityNo ?? "-"}</p>
                    <p className="text-xs text-slate-500">
                      {user.organization ?? "-"}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                      {roleNames[user.role]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        user.isActive
                          ? "bg-primary-100 text-primary-900"
                          : "bg-red-100 text-red-900"
                      }`}
                    >
                      {user.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(user)}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Edit3 aria-hidden="true" className="size-3.5" />
                        <span>Ubah</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(user)}
                        disabled={isPending || user.id === currentUserId}
                        title={
                          user.id === currentUserId
                            ? "Tidak dapat menonaktifkan akun sendiri"
                            : undefined
                        }
                        className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Power aria-hidden="true" className="size-3.5" />
                        <span>
                          {user.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </span>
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
