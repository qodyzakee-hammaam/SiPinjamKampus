"use client";

import { useEffect, useRef } from "react";
import { X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A table row that expands directly beneath the row being edited. On narrow
 * screens the table scrolls horizontally, so the panel sticks to the left edge
 * and is capped to the viewport width to stay fully visible.
 */
export function InlineEditRow({
  id,
  colSpan,
  title,
  description,
  icon: Icon,
  tone = "primary",
  heading: Heading = "h2",
  onClose,
  children,
}: {
  id: string;
  colSpan: number;
  title: string;
  description?: string;
  icon: LucideIcon;
  tone?: "primary" | "warning";
  heading?: "h2" | "h3";
  onClose: () => void;
  children: React.ReactNode;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const titleId = `${id}-title`;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    section.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "nearest",
    });
    section
      .querySelector<HTMLElement>("input:not([readonly]), select, textarea")
      ?.focus({ preventScroll: true });
  }, []);

  return (
    <tr id={id}>
      <td
        colSpan={colSpan}
        className={cn(
          "p-3 sm:px-4 sm:pb-4",
          tone === "primary" ? "bg-primary-50/60" : "bg-amber-50/60",
        )}
      >
        <section
          ref={sectionRef}
          aria-labelledby={titleId}
          onKeyDown={(event) => {
            if (event.key === "Escape") onClose();
          }}
          className={cn(
            "inline-edit-enter sticky left-3 max-w-[calc(100vw-3.5rem)] scroll-mt-24 rounded-xl border bg-white p-4 shadow-sm sm:p-5 md:static md:max-w-none",
            tone === "primary" ? "border-primary-200" : "border-amber-300",
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-lg",
                  tone === "primary"
                    ? "bg-primary-50 text-primary-800"
                    : "bg-amber-100 text-amber-900",
                )}
              >
                <Icon className="size-4" />
              </span>
              <div className="min-w-0">
                <Heading
                  id={titleId}
                  className="text-base font-semibold break-words text-slate-900"
                >
                  {title}
                </Heading>
                {description ? (
                  <p className="mt-0.5 text-sm text-slate-600">{description}</p>
                ) : null}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup formulir"
              title="Tutup (Esc)"
              className="flex size-9 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-primary-700"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
          <div className="mt-4">{children}</div>
        </section>
      </td>
    </tr>
  );
}

/** Classes for the row whose inline panel is open. */
export function editingRowClass(open: boolean, tone: "primary" | "warning") {
  if (!open) return "hover:bg-slate-50/70";
  return tone === "primary"
    ? "bg-primary-50/60 [&>td:first-child]:shadow-[inset_3px_0_0_var(--color-primary-800)]"
    : "bg-amber-50/60 [&>td:first-child]:shadow-[inset_3px_0_0_var(--color-amber-500)]";
}
