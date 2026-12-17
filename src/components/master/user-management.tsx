"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Fragment, useState, useTransition } from "react";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { Edit3, Plus, Power, Users, X } from "lucide-react";
import type { Role } from "@/generated/prisma/enums";
import {
  editingRowClass,
  InlineEditRow,
} from "@/components/master/inline-edit-row";
import { PasswordInput } from "@/components/password-input";
import { PasswordStrengthMeter } from "@/components/password-strength-meter";
import { GlideSelect } from "@/components/ui/glide-select";
import {
  PASSWORD_HELPER_TEXT,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/lib/validators/password";
import {
  RowActionButton,
  RowActionDivider,
  RowActions,
} from "@/components/ui/row-actions";
import { notifyRealtimeMutation } from "@/lib/realtime-client";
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

const fieldClassName =
  "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-primary-700 focus:outline-2 focus:outline-primary-700";

const passwordFieldClassName =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-primary-700 focus:outline-2 focus:outline-primary-700";

const roleBadgeClasses: Record<Role, string> = {
  ADMIN: "bg-primary-100 text-primary-900",
  OFFICER: "bg-sky-100 text-sky-900",
  BORROWER: "bg-slate-100 text-slate-800",
};

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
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

  const createPassword =
    useWatch({ control: createForm.control, name: "password" }) ?? "";
  const editPassword =
    useWatch({ control: editForm.control, name: "password" }) ?? "";
  const createRole =
    useWatch({ control: createForm.control, name: "role" }) ?? "BORROWER";
  const editRole =
    useWatch({ control: editForm.control, name: "role" }) ?? "BORROWER";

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
    if (editing?.id === user.id) {
      setEditing(null);
      return;
    }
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
      notifyRealtimeMutation(["admin"]);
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
      notifyRealtimeMutation(["admin"]);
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
      notifyRealtimeMutation(["admin"]);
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
        <button type="button" onClick={openCreate} className="btn btn-primary">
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
        <section className="inline-edit-enter rounded-xl border border-primary-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Tambah Pengguna Baru
              </h3>
              <p className="mt-0.5 text-sm text-slate-600">
                Daftarkan akun kampus beserta peran aksesnya.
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
          <form
            onSubmit={createForm.handleSubmit(submitCreate)}
            className="grid gap-4 md:grid-cols-2"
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
                className={fieldClassName}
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
                className={fieldClassName}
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
              <PasswordInput
                id="create-user-password"
                autoComplete="new-password"
                minLength={PASSWORD_MIN_LENGTH}
                maxLength={PASSWORD_MAX_LENGTH}
                placeholder={`Contoh: Sandi@2026 (${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} karakter)`}
                {...createForm.register("password")}
                aria-describedby="create-user-password-strength"
                containerClassName="mt-1"
                className={passwordFieldClassName}
              />
              <PasswordStrengthMeter
                id="create-user-password-strength"
                password={createPassword}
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
              <GlideSelect
                id="create-user-role"
                ariaLabel="Peran"
                value={createRole}
                onChange={(nextValue) =>
                  createForm.setValue("role", nextValue as Role, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                showTags={false}
                className="mt-1"
                options={Object.entries(roleNames).map(
                  ([roleValue, roleLabel]) => ({
                    value: roleValue,
                    label: roleLabel,
                  }),
                )}
              />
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
                className={fieldClassName}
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
                className={fieldClassName}
              />
            </div>

            <div className="flex flex-wrap gap-3 md:col-span-2">
              <button
                type="submit"
                disabled={isPending}
                className="btn btn-primary"
              >
                {isPending ? "Menyimpan…" : "Simpan Pengguna"}
              </button>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="btn btn-outline"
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
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold tracking-wide text-slate-600 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3.5">
                  Pengguna
                </th>
                <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                  Identitas
                </th>
                <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                  Peran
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
              {users.map((user) => {
                const isEditing = editing?.id === user.id;
                const isSelf = user.id === currentUserId;
                return (
                  <Fragment key={user.id}>
                    <tr
                      className={`align-middle transition-colors ${editingRowClass(
                        isEditing,
                        "primary",
                      )}`}
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary-800"
                          >
                            {getInitials(user.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 font-semibold text-slate-900">
                              <span className="truncate">{user.name}</span>
                              {isSelf ? (
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                                  Anda
                                </span>
                              ) : null}
                            </p>
                            <p className="truncate text-xs text-slate-600">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        {user.identityNo || user.organization ? (
                          <>
                            <p className="font-medium text-slate-800">
                              {user.identityNo ?? "-"}
                            </p>
                            {user.organization ? (
                              <p className="text-xs text-slate-500">
                                {user.organization}
                              </p>
                            ) : null}
                          </>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${roleBadgeClasses[user.role]}`}
                        >
                          {roleNames[user.role]}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            user.isActive
                              ? "bg-primary-100 text-primary-900"
                              : "bg-red-100 text-red-900"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`size-1.5 rounded-full ${
                              user.isActive ? "bg-primary-700" : "bg-red-700"
                            }`}
                          />
                          {user.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <RowActions label={`Aksi untuk ${user.name}`}>
                          <RowActionButton
                            icon={Edit3}
                            label="Ubah"
                            tone="primary"
                            active={isEditing}
                            aria-expanded={isEditing}
                            aria-controls={
                              isEditing ? `edit-user-${user.id}` : undefined
                            }
                            onClick={() => openEdit(user)}
                          />
                          <RowActionDivider />
                          <RowActionButton
                            icon={Power}
                            label={user.isActive ? "Nonaktifkan" : "Aktifkan"}
                            tone={user.isActive ? "danger" : "primary"}
                            className="min-w-[6.75rem]"
                            disabled={isPending || isSelf}
                            title={
                              isSelf
                                ? "Tidak dapat menonaktifkan akun sendiri"
                                : user.isActive
                                  ? "Nonaktifkan akun"
                                  : "Aktifkan akun"
                            }
                            onClick={() => handleToggleActive(user)}
                          />
                        </RowActions>
                      </td>
                    </tr>

                    {isEditing ? (
                      <InlineEditRow
                        id={`edit-user-${user.id}`}
                        colSpan={5}
                        heading="h3"
                        icon={Edit3}
                        title={`Ubah Pengguna: ${user.name}`}
                        description="Kosongkan kata sandi bila tidak ingin mengganti sandi pengguna."
                        onClose={() => setEditing(null)}
                      >
                        <form
                          onSubmit={editForm.handleSubmit(submitUpdate)}
                          className="grid gap-4 md:grid-cols-2"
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
                              className={fieldClassName}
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
                              className={fieldClassName}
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
                            <PasswordInput
                              id="edit-user-password"
                              autoComplete="new-password"
                              maxLength={PASSWORD_MAX_LENGTH}
                              placeholder="Kosongkan jika tidak diubah"
                              {...editForm.register("password")}
                              aria-describedby="edit-user-password-strength"
                              containerClassName="mt-1"
                              className={passwordFieldClassName}
                            />
                            {editPassword.length > 0 ? (
                              <PasswordStrengthMeter
                                id="edit-user-password-strength"
                                password={editPassword}
                              />
                            ) : (
                              <p
                                id="edit-user-password-strength"
                                className="mt-1.5 text-xs text-slate-600"
                              >
                                {PASSWORD_HELPER_TEXT}
                              </p>
                            )}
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
                            <GlideSelect
                              id="edit-user-role"
                              ariaLabel="Peran"
                              value={editRole}
                              onChange={(nextValue) =>
                                editForm.setValue("role", nextValue as Role, {
                                  shouldDirty: true,
                                  shouldValidate: true,
                                })
                              }
                              showTags={false}
                              className="mt-1"
                              options={Object.entries(roleNames).map(
                                ([roleValue, roleLabel]) => ({
                                  value: roleValue,
                                  label: roleLabel,
                                }),
                              )}
                            />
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
                              className={fieldClassName}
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
                              className={fieldClassName}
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

                          <div className="flex flex-wrap gap-3 md:col-span-2">
                            <button
                              type="submit"
                              disabled={isPending}
                              className="btn btn-primary"
                            >
                              {isPending ? "Menyimpan…" : "Simpan Perubahan"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditing(null)}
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
