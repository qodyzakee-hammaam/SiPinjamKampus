"use client";

import { useActionState } from "react";
import { register } from "@/app/daftar/actions";
import { PasswordInput } from "@/components/password-input";

const fieldClassName =
  "block w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 shadow-xs focus:border-primary-700 focus:outline-2 focus:outline-primary-700";
const inputClassName = `mt-1.5 ${fieldClassName}`;
// PasswordInput carries the margin on its wrapper so the toggle stays centred.
const passwordClassName = fieldClassName;

export function RegisterForm() {
  const [error, action, pending] = useActionState(register, "");

  return (
    <form action={action} className="mt-8 grid gap-5" noValidate>
      <div>
        <label
          htmlFor="name"
          className="block text-sm font-medium text-slate-900"
        >
          Nama lengkap
        </label>
        <input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          required
          className={inputClassName}
        />
      </div>
      <div>
        <label
          htmlFor="email"
          className="block text-sm font-medium text-slate-900"
        >
          Email kampus
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          placeholder="nama@paramadina.ac.id"
          className={inputClassName}
        />
        <p className="mt-1.5 text-xs text-slate-600">
          Hanya email @paramadina.ac.id atau subdomainnya.
        </p>
      </div>
      <div>
        <label
          htmlFor="password"
          className="block text-sm font-medium text-slate-900"
        >
          Kata sandi
        </label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
          containerClassName="mt-1.5"
          className={passwordClassName}
        />
        <p className="mt-1.5 text-xs text-slate-600">Minimal 8 karakter.</p>
      </div>
      <div>
        <label
          htmlFor="confirmPassword"
          className="block text-sm font-medium text-slate-900"
        >
          Ulangi kata sandi
        </label>
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          required
          containerClassName="mt-1.5"
          className={passwordClassName}
        />
      </div>
      {error ? (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
        >
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary w-full"
      >
        {pending ? "Membuat akun…" : "Daftar"}
      </button>
    </form>
  );
}
