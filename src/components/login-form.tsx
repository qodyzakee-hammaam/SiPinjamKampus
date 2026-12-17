"use client";

import { Suspense, useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { login, type LoginActionState } from "@/app/login/actions";
import { PasswordInput } from "@/components/password-input";
import { loginSchema, LOGIN_PASSWORD_MAX_LENGTH } from "@/lib/validators/auth";
import { PASSWORD_MIN_LENGTH } from "@/lib/validators/password";

type LoginField = "email" | "password";
type LoginFieldErrors = Partial<Record<LoginField, string>>;

const INITIAL_STATE: LoginActionState = { error: "", fieldErrors: {} };

const baseFieldClass =
  "block w-full rounded-md border bg-white px-3.5 py-2.5 text-slate-900 shadow-xs transition-colors focus:outline-2";
const normalBorderClass =
  "border-slate-300 focus:border-primary-700 focus:outline-primary-700";
const errorBorderClass =
  "border-red-400 focus:border-red-600 focus:outline-red-600";

function CallbackUrlField() {
  const searchParams = useSearchParams();
  const raw = searchParams.get("callbackUrl") ?? "/katalog";
  const safe = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/katalog";
  return <input type="hidden" name="callbackUrl" value={safe} />;
}

function getLoginErrors(values: {
  email: string;
  password: string;
}): LoginFieldErrors {
  const parsed = loginSchema.safeParse(values);
  if (parsed.success) return {};
  const flattened = parsed.error.flatten().fieldErrors;
  return {
    email: flattened.email?.[0],
    password: flattened.password?.[0],
  };
}

export function LoginForm() {
  const [serverState, action, pending] = useActionState(login, INITIAL_STATE);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [clientErrors, setClientErrors] = useState<LoginFieldErrors>({});

  const emailError = submitted
    ? (clientErrors.email ?? serverState.fieldErrors.email)
    : undefined;
  const passwordError = submitted
    ? (clientErrors.password ?? serverState.fieldErrors.password)
    : undefined;

  function handleEmailChange(value: string) {
    setEmail(value);
    if (submitted) {
      setClientErrors(getLoginErrors({ email: value, password }));
    }
  }

  function handlePasswordChange(value: string) {
    setPassword(value);
    if (submitted) {
      setClientErrors(getLoginErrors({ email, password: value }));
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    setSubmitted(true);
    const nextErrors = getLoginErrors({ email, password });
    if (nextErrors.email || nextErrors.password) {
      event.preventDefault();
      setClientErrors(nextErrors);

      const firstInvalidId = nextErrors.email ? "email" : "password";
      event.currentTarget
        .querySelector<HTMLInputElement>(`#${firstInvalidId}`)
        ?.focus();
      return;
    }
    setClientErrors({});
  }

  return (
    <form
      action={action}
      onSubmit={handleSubmit}
      className="mt-7 grid gap-5"
      noValidate
    >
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
          value={email}
          onChange={(event) => handleEmailChange(event.target.value)}
          aria-invalid={emailError ? "true" : undefined}
          aria-describedby={
            emailError ? "login-email-error" : "login-email-hint"
          }
          placeholder="nama@paramadina.ac.id"
          className={`mt-1.5 ${baseFieldClass} ${emailError ? errorBorderClass : normalBorderClass}`}
        />
        {emailError ? (
          <p
            id="login-email-error"
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
          >
            <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
            <span>{emailError}</span>
          </p>
        ) : (
          <p id="login-email-hint" className="mt-1.5 text-xs text-slate-600">
            Hanya email @paramadina.ac.id atau subdomainnya.
          </p>
        )}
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
          minLength={PASSWORD_MIN_LENGTH}
          maxLength={LOGIN_PASSWORD_MAX_LENGTH}
          placeholder="Masukkan kata sandi akun"
          value={password}
          onChange={(event) => handlePasswordChange(event.target.value)}
          aria-invalid={passwordError ? "true" : undefined}
          aria-describedby={
            passwordError ? "login-password-error" : "login-password-hint"
          }
          containerClassName="mt-1.5"
          className={`${baseFieldClass} ${passwordError ? errorBorderClass : normalBorderClass}`}
        />
        {passwordError ? (
          <p
            id="login-password-error"
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
          >
            <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
            <span>{passwordError}</span>
          </p>
        ) : (
          <p id="login-password-hint" className="mt-1.5 text-xs text-slate-600">
            Masukkan kata sandi akun Anda.
          </p>
        )}
      </div>

      {serverState.error && !clientErrors.email && !clientErrors.password ? (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
        >
          {serverState.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className="btn btn-primary w-full"
      >
        {pending ? "Memeriksa akun…" : "Masuk"}
      </button>
    </form>
  );
}
