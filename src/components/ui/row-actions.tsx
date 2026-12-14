import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Compact, grouped row actions for data tables. Buttons share one rounded
 * container so a row reads as a single toolbar instead of loose buttons.
 */
export function RowActions({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-1 shadow-xs",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function RowActionDivider() {
  return <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-slate-200" />;
}

type Tone = "neutral" | "primary" | "warning" | "danger";

const toneClasses: Record<Tone, { idle: string; active: string }> = {
  neutral: {
    idle: "text-slate-700 hover:bg-slate-100 hover:text-slate-900",
    active: "bg-slate-800 text-white hover:bg-slate-900",
  },
  primary: {
    idle: "text-primary-800 hover:bg-primary-50 hover:text-primary-900",
    active: "bg-primary-800 text-white hover:bg-primary-900",
  },
  warning: {
    idle: "text-amber-800 hover:bg-amber-50 hover:text-amber-900",
    active: "bg-amber-100 text-amber-900 ring-1 ring-amber-300 ring-inset",
  },
  danger: {
    idle: "text-red-700 hover:bg-red-50 hover:text-red-800",
    active: "bg-red-700 text-white",
  },
};

type RowActionButtonProps = Omit<
  React.ComponentProps<"button">,
  "children" | "type"
> & {
  icon: LucideIcon;
  label: string;
  tone?: Tone;
  active?: boolean;
  /**
   * `always`: icon + text. `wide`: text only from the xl breakpoint.
   * `never`: icon only. The accessible name is always `label`.
   */
  showLabel?: "always" | "wide" | "never";
};

export function RowActionButton({
  icon: Icon,
  label,
  tone = "neutral",
  active = false,
  showLabel = "always",
  className,
  title,
  ...props
}: RowActionButtonProps) {
  const tones = toneClasses[tone];
  return (
    <button
      type="button"
      aria-label={label}
      title={title ?? (showLabel === "always" ? undefined : label)}
      className={cn(
        "inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent motion-reduce:transition-none",
        active ? tones.active : tones.idle,
        showLabel === "never" && "px-0",
        showLabel === "wide" && "px-0 xl:px-2.5",
        className,
      )}
      {...props}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {showLabel === "never" ? null : (
        <span className={showLabel === "wide" ? "hidden xl:inline" : undefined}>
          {label}
        </span>
      )}
    </button>
  );
}
