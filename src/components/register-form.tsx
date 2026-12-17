"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { register, type RegisterActionState } from "@/app/daftar/actions";
import { PasswordInput } from "@/components/password-input";
import { PasswordStrengthMeter } from "@/components/password-strength-meter";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/lib/validators/password";
import { registerSchema } from "@/lib/validators/user";

type RegisterField = "name" | "email" | "password" | "confirmPassword";
type RegisterFieldErrors = Partial<Record<RegisterField, string>>;

const INITIAL_STATE: RegisterActionState = { error: "", fieldErrors: {} };

const baseFieldClass =
  "block w-full rounded-md border bg-white px-3.5 py-2.5 text-slate-900 shadow-xs transition-colors focus:outline-2";
const normalBorderClass =
  "border-slate-300 focus:border-primary-700 focus:outline-primary-700";
const errorBorderClass =
  "border-red-400 focus:border-red-600 focus:outline-red-600";
const validBorderClass =
  "border-emerald-400 focus:border-emerald-600 focus:outline-emerald-600";

function getRegisterErrors(
  values: Record<RegisterField, string>,
): RegisterFieldErrors {
  const parsed = registerSchema.safeParse(values);
  if (parsed.success) return {};
  const flattened = parsed.error.flatten().fieldErrors;
  return {
    name: flattened.name?.[0],
    email: flattened.email?.[0],
    password: flattened.password?.[0],
    confirmPassword: flattened.confirmPassword?.[0],
  };
}

export function RegisterForm() {
  const [serverState, action, pending] = useActionState(
    register,
    INITIAL_STATE,
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [clientErrors, setClientErrors] = useState<RegisterFieldErrors>({});

  const values = { name, email, password, confirmPassword };

  const nameError = submitted
    ? (clientErrors.name ?? serverState.fieldErrors.name)
    : undefined;
  const emailError = submitted
    ? (clientErrors.email ?? serverState.fieldErrors.email)
    : undefined;
  const passwordError = submitted
    ? (clientErrors.password ?? serverState.fieldErrors.password)
    : undefined;
  const confirmPasswordError = submitted
    ? (clientErrors.confirmPassword ?? serverState.fieldErrors.confirmPassword)
    : undefined;

  const showConfirmMatch =
    submitted &&
    !confirmPasswordError &&
    confirmPassword.length > 0 &&
    password.length > 0 &&
    confirmPassword === password;

  function handleFieldChange(field: RegisterField, nextValue: string) {
    const nextValues = { ...values, [field]: nextValue };
    if (field === "name") setName(nextValue);
    if (field === "email") setEmail(nextValue);
    if (field === "password") setPassword(nextValue);
    if (field === "confirmPassword") setConfirmPassword(nextValue);

    if (submitted) {
      setClientErrors(getRegisterErrors(nextValues));
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    setSubmitted(true);
    const nextErrors = getRegisterErrors(values);
    const hasErrors = Boolean(
      nextErrors.name ||
      nextErrors.email ||
      nextErrors.password ||
      nextErrors.confirmPassword,
    );

    if (hasErrors) {
      event.preventDefault();
      setClientErrors(nextErrors);

      const order: RegisterField[] = [
        "name",
        "email",
        "password",
        "confirmPassword",
      ];
      const firstInvalid = order.find((key) => Boolean(nextErrors[key]));
      if (firstInvalid) {
        event.currentTarget
          .querySelector<HTMLInputElement>(`#${firstInvalid}`)
          ?.focus();
      }
      return;
    }
    setClientErrors({});
  }

  const hasClientErrors = Boolean(
    clientErrors.name ||
    clientErrors.email ||
    clientErrors.password ||
    clientErrors.confirmPassword,
  );

  return (
    <form
      action={action}
      onSubmit={handleSubmit}
      className="mt-7 grid gap-5"
      noValidate
    >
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
          placeholder="Masukkan nama lengkap"
          value={name}
          onChange={(event) => handleFieldChange("name", event.target.value)}
          aria-invalid={nameError ? "true" : undefined}
          aria-describedby={nameError ? "register-name-error" : undefined}
          className={`mt-1.5 ${baseFieldClass} ${nameError ? errorBorderClass : normalBorderClass}`}
        />
        {nameError ? (
          <p
            id="register-name-error"
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
          >
            <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
            <span>{nameError}</span>
          </p>
        ) : null}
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
          value={email}
          onChange={(event) => handleFieldChange("email", event.target.value)}
          aria-invalid={emailError ? "true" : undefined}
          aria-describedby={
            emailError ? "register-email-error" : "register-email-hint"
          }
          placeholder="nama@paramadina.ac.id"
          className={`mt-1.5 ${baseFieldClass} ${emailError ? errorBorderClass : normalBorderClass}`}
        />
        {emailError ? (
          <p
            id="register-email-error"
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
          >
            <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
            <span>{emailError}</span>
          </p>
        ) : (
          <p id="register-email-hint" className="mt-1.5 text-xs text-slate-600">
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
          autoComplete="new-password"
          required
          minLength={PASSWORD_MIN_LENGTH}
          maxLength={PASSWORD_MAX_LENGTH}
          placeholder={`Contoh: Sandi@2026 (${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} karakter)`}
          value={password}
          onChange={(event) =>
            handleFieldChange("password", event.target.value)
          }
          aria-invalid={passwordError ? "true" : undefined}
          aria-describedby={
            passwordError
              ? "register-password-error register-password-strength"
              : "register-password-strength"
          }
          containerClassName="mt-1.5"
          className={`${baseFieldClass} ${passwordError ? errorBorderClass : normalBorderClass}`}
        />
        {passwordError ? (
          <p
            id="register-password-error"
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
          >
            <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
            <span>{passwordError}</span>
          </p>
        ) : null}
        <PasswordStrengthMeter
          id="register-password-strength"
          password={password}
        />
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
          maxLength={PASSWORD_MAX_LENGTH}
          placeholder="Ketik ulang kata sandi"
          value={confirmPassword}
          onChange={(event) =>
            handleFieldChange("confirmPassword", event.target.value)
          }
          aria-invalid={confirmPasswordError ? "true" : undefined}
          aria-describedby={
            confirmPasswordError
              ? "register-confirm-error"
              : showConfirmMatch
                ? "register-confirm-match"
                : undefined
          }
          containerClassName="mt-1.5"
          className={`${baseFieldClass} ${
            confirmPasswordError
              ? errorBorderClass
              : showConfirmMatch
                ? validBorderClass
                : normalBorderClass
          }`}
        />
        {confirmPasswordError ? (
          <p
            id="register-confirm-error"
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
          >
            <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
            <span>{confirmPasswordError}</span>
          </p>
        ) : showConfirmMatch ? (
          <p
            id="register-confirm-match"
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-emerald-700"
          >
            <CheckCircle2 aria-hidden="true" className="size-3.5 shrink-0" />
            <span>Kata sandi cocok.</span>
          </p>
        ) : null}
      </div>

      {serverState.error && !hasClientErrors ? (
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
        {pending ? "Membuat akun…" : "Daftar"}
      </button>
    </form>
  );
}
