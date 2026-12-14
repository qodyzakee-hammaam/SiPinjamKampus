"use client";

import { Suspense, useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { login } from "@/app/login/actions";
import { PasswordInput } from "@/components/password-input";

function CallbackUrlField() {
  const searchParams = useSearchParams();
  const raw = searchParams.get("callbackUrl") ?? "/katalog";
  const safe = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/katalog";
  return <input type="hidden" name="callbackUrl" value={safe} />;
}

export function LoginForm() {
  const [error, action, pending] = useActionState(login, "");

  return (
    <form action={action} className="mt-8 grid gap-5" noValidate>
      <Suspense
        fallback={<input type="hidden" name="callbackUrl" value="/katalog" />}
      >
        <CallbackUrlField />
      </Suspense>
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
          className="mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 shadow-xs focus:border-primary-700 focus:outline-2 focus:outline-primary-700"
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
          autoComplete="current-password"
          required
          containerClassName="mt-1.5"
          className="block w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 shadow-xs focus:border-primary-700 focus:outline-2 focus:outline-primary-700"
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
        {pending ? "Memeriksa akun…" : "Masuk"}
      </button>
    </form>
  );
}
