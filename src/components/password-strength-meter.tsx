"use client";

import { CheckCircle2, Circle, ShieldAlert, ShieldCheck } from "lucide-react";
import {
  evaluatePasswordStrength,
  PASSWORD_HELPER_TEXT,
  type PasswordStrengthLevel,
} from "@/lib/validators/password";

const LEVEL_STYLES: Record<
  PasswordStrengthLevel,
  { bar: string; badge: string }
> = {
  empty: {
    bar: "bg-slate-200",
    badge: "border-slate-200 bg-slate-50 text-slate-600",
  },
  weak: {
    bar: "bg-red-500",
    badge: "border-red-200 bg-red-50 text-red-800",
  },
  fair: {
    bar: "bg-amber-500",
    badge: "border-amber-200 bg-amber-50 text-amber-900",
  },
  strong: {
    bar: "bg-primary-800",
    badge: "border-primary-200 bg-primary-50 text-primary-900",
  },
  very_strong: {
    bar: "bg-emerald-600",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
};

export function PasswordStrengthMeter({
  password,
  id,
}: {
  password: string;
  id?: string;
}) {
  const result = evaluatePasswordStrength(password);
  const style = LEVEL_STYLES[result.level];

  return (
    <div id={id} className="mt-2 grid gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600">{PASSWORD_HELPER_TEXT}</p>
        {result.label ? (
          <span
            aria-live="polite"
            data-testid="password-strength-label"
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.badge}`}
          >
            {result.isValid ? (
              <ShieldCheck aria-hidden="true" className="size-3" />
            ) : (
              <ShieldAlert aria-hidden="true" className="size-3" />
            )}
            <span>{result.label}</span>
          </span>
        ) : null}
      </div>

      {/* 4-segment strength bar */}
      <div
        role="progressbar"
        aria-label="Kekuatan kata sandi"
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={result.segments}
        aria-valuetext={result.label || "Belum diisi"}
        className="grid grid-cols-4 gap-1.5"
      >
        {[1, 2, 3, 4].map((step) => {
          const filled = step <= result.segments;
          return (
            <span
              key={step}
              className={`h-1.5 rounded-full transition-colors duration-200 motion-reduce:transition-none ${
                filled ? style.bar : "bg-slate-200"
              }`}
            />
          );
        })}
      </div>

      {/* Live criteria checklist */}
      <ul
        aria-label="Kriteria kata sandi"
        className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs"
      >
        {result.rules.map((rule) => (
          <li
            key={rule.key}
            className={`flex items-center gap-1.5 transition-colors duration-150 ${
              rule.met ? "font-medium text-emerald-800" : "text-slate-600"
            }`}
          >
            {rule.met ? (
              <CheckCircle2
                aria-hidden="true"
                className="size-3.5 shrink-0 text-emerald-600"
              />
            ) : (
              <Circle
                aria-hidden="true"
                className="size-3.5 shrink-0 text-slate-300"
              />
            )}
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
