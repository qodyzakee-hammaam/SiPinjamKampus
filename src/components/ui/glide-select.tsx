"use client";

import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, Tick02Icon } from "@hugeicons/core-free-icons";

export interface GlideSelectOption {
  value: string;
  label: ReactNode;
  tag?: string;
}

export interface GlideSelectProps {
  options?: (string | GlideSelectOption)[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, option: GlideSelectOption) => void;
  placeholder?: string;
  showTags?: boolean;
  accentColor?: string;
  surfaceColor?: string;
  highlightColor?: string;
  textColor?: string;
  size?: "sm" | "md" | "lg";
  radius?: number;
  menuWidth?: number;
  placement?: "top" | "bottom";
  align?: "left" | "right";
  popDuration?: number;
  glideDuration?: number;
  rememberPosition?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  id?: string;
  name?: string;
  fullWidth?: boolean;
  className?: string;
}

type Phase = "closed" | "open" | "closing";

const SIZES: Record<
  "sm" | "md" | "lg",
  { chip: number; row: number; font: number }
> = {
  sm: { chip: 32, row: 30, font: 12 },
  md: { chip: 38, row: 34, font: 13 },
  lg: { chip: 44, row: 38, font: 14 },
};
const GAP = 2;
const MENU_GAP = 6;
const DEFAULT_OPTIONS: (string | GlideSelectOption)[] = ["One", "Two", "Three"];

const norm = (o: string | GlideSelectOption): GlideSelectOption =>
  typeof o === "string" ? { value: o, label: o } : o;
const textOf = (it: GlideSelectOption) =>
  typeof it.label === "string" ? it.label : it.value;
const typeaheadIndex = (
  items: GlideSelectOption[],
  from: number,
  ch: string,
) => {
  const c = ch.toLowerCase();
  const n = items.length;
  for (let k = 1; k <= n; k++) {
    const i = (from + k) % n;
    if (textOf(items[i]).toLowerCase().startsWith(c)) return i;
  }
  return from;
};

export function GlideSelect({
  options = DEFAULT_OPTIONS,
  value,
  defaultValue,
  onChange,
  placeholder = "Pilih…",
  showTags = true,
  accentColor = "#166395",
  surfaceColor = "#ffffff",
  highlightColor = "#dcebf6",
  textColor = "#0f172a",
  size = "lg",
  radius = 10,
  menuWidth = 200,
  placement = "bottom",
  align = "left",
  popDuration = 180,
  glideDuration = 220,
  rememberPosition = true,
  disabled = false,
  ariaLabel,
  id: externalId,
  name,
  fullWidth = true,
  className = "",
}: GlideSelectProps) {
  const items = options.map(norm);
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value !== undefined ? value : inner;
  const selected = items.findIndex((it) => it.value === current);
  const [phase, setPhase] = useState<Phase>("closed");
  const [active, setActive] = useState<number | null>(null);
  const effectivePhase: Phase = disabled ? "closed" : phase;
  const effectiveActive = disabled ? null : active;
  const [side, setSide] = useState<"top" | "bottom">(placement);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const instant = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const scrub = useRef<{ id: number; top: number } | null>(null);
  const reactId = useId();
  const controlId = externalId ?? reactId;
  const S = SIZES[size] ?? SIZES.lg;
  const step = S.row + GAP;
  const popOut = Math.round((popDuration * 2) / 3);

  useLayoutEffect(() => {
    if (effectivePhase !== "open") return;
    const el = menuRef.current;
    const root = rootRef.current;
    if (!el || !root) return;
    const r = root.getBoundingClientRect();
    const need = Math.min(el.offsetHeight, 288) + MENU_GAP;
    setSide(
      placement === "bottom" && r.bottom + need > window.innerHeight
        ? "top"
        : placement === "top" && r.top - need < 0
          ? "bottom"
          : placement,
    );
    el.style.transitionDuration = instant.current ? "0ms" : "";
    el.dataset.state = "closed";
    void el.offsetHeight;
    el.dataset.state = "open";
    const p = pillRef.current;
    if (p) {
      p.style.transition = "none";
      p.style.transform = `translateY(${Math.max(0, selected) * step}px)`;
      p.style.opacity = "0";
      void p.offsetHeight;
      p.style.transition = "";
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectivePhase]);

  useLayoutEffect(() => {
    const p = pillRef.current;
    if (!p || effectivePhase !== "open") return;
    if (effectiveActive === null) {
      p.style.opacity = "0";
      return;
    }
    const jump = instant.current || p.style.opacity !== "1";
    p.style.transitionDuration = jump ? "0ms, 150ms" : "";
    p.style.transform = `translateY(${effectiveActive * step}px)`;
    p.style.opacity = "1";
    instant.current = false;
  }, [effectiveActive, effectivePhase, step]);

  const open = (viaKey: boolean) => {
    if (disabled || !items.length) return;
    clearTimeout(closeTimer.current);
    instant.current = viaKey;
    setActive(selected >= 0 ? selected : viaKey ? 0 : null);
    setPhase("open");
  };

  const close = (mode: "instant" | "pop") => {
    setActive(null);
    clearTimeout(closeTimer.current);
    const el = menuRef.current;
    if (mode === "instant" || !el) {
      setPhase("closed");
      return;
    }
    el.style.transitionDuration = "";
    el.dataset.state = "closed";
    setPhase("closing");
    closeTimer.current = setTimeout(() => setPhase("closed"), popOut + 20);
  };

  const pick = (i: number, viaKey: boolean) => {
    const it = items[i];
    if (!it) {
      close("instant");
      return;
    }
    if (it.value !== current) {
      if (value === undefined) setInner(it.value);
      onChange?.(it.value, it);
      if (!viaKey && rootRef.current) rootRef.current.dataset.swap = "";
    }
    close(viaKey ? "instant" : "pop");
    triggerRef.current?.focus({ preventScroll: true });
  };

  const onTriggerKey = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const k = e.key;
    const n = items.length;
    const cur = active ?? Math.max(0, selected);
    if (phase !== "open") {
      if (k === "Enter" || k === " " || k === "ArrowDown" || k === "ArrowUp") {
        e.preventDefault();
        open(true);
      }
      return;
    }
    const go = (i: number) => {
      e.preventDefault();
      instant.current = true;
      setActive(Math.min(n - 1, Math.max(0, i)));
    };
    if (k === "ArrowDown" || k === "ArrowUp")
      go(active === null ? cur : cur + (k === "ArrowDown" ? 1 : -1));
    else if (k === "Home" || k === "End") go(k === "Home" ? 0 : n - 1);
    else if (k === "Enter" || k === " ") {
      e.preventDefault();
      pick(cur, true);
    } else if (k === "Escape" || k === "Tab") {
      if (k === "Escape") e.preventDefault();
      close("instant");
    } else if (k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      go(typeaheadIndex(items, cur, k));
    }
  };

  useEffect(() => {
    if (effectivePhase === "closed") return undefined;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        close("pop");
      }
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectivePhase]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const rowAt = (y: number) => {
    const s = scrub.current;
    if (!s) return null;
    const i = Math.floor((y - s.top) / step);
    return i >= 0 && i < items.length ? i : null;
  };

  const onListDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrub.current || e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    scrub.current = {
      id: e.pointerId,
      top: e.currentTarget.getBoundingClientRect().top,
    };
    instant.current = true;
    setActive(rowAt(e.clientY));
  };

  const onListMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!scrub.current || scrub.current.id !== e.pointerId) return;
    const i = rowAt(e.clientY);
    if (i !== active) setActive(i);
  };

  const onListUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!scrub.current || scrub.current.id !== e.pointerId) return;
    const i = e.type === "pointerup" ? rowAt(e.clientY) : null;
    scrub.current = null;
    if (i !== null) pick(i, false);
    else if (!rememberPosition) setActive(null);
  };

  const onListOver = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || scrub.current) return;
    const row = (e.target as HTMLElement).closest<HTMLElement>("[data-index]");
    if (!row) return;
    const i = Number(row.dataset.index);
    if (i !== active) setActive(i);
  };

  const origin = `${side === "bottom" ? "top" : "bottom"} ${align}`;

  return (
    <div
      ref={rootRef}
      className={`group relative data-[disabled]:opacity-50 ${
        fullWidth ? "block w-full" : "inline-block"
      } ${className}`}
      data-size={size}
      data-disabled={disabled ? "" : undefined}
      style={
        {
          "--gs-accent": accentColor,
          "--gs-surface": surfaceColor,
          "--gs-highlight": highlightColor,
          "--gs-text": textColor,
          "--gs-radius": `${radius}px`,
          "--gs-inner-radius": `${Math.max(4, radius - 3)}px`,
          "--gs-chip": `${S.chip}px`,
          "--gs-row": `${S.row}px`,
          "--gs-font": `${S.font}px`,
          "--gs-menu-w": `${menuWidth}px`,
          "--gs-pop": `${popDuration}ms`,
          "--gs-pop-out": `${popOut}ms`,
          "--gs-glide": `${glideDuration}ms`,
          "--gs-origin": origin,
        } as CSSProperties
      }
      onAnimationEnd={(e) => {
        if (e.animationName === "gs-swap" && rootRef.current) {
          delete rootRef.current.dataset.swap;
        }
      }}
    >
      {name ? <input type="hidden" name={name} value={current} /> : null}

      <button
        ref={triggerRef}
        id={controlId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={effectivePhase === "open"}
        aria-controls={`${controlId}-list`}
        aria-activedescendant={
          effectiveActive !== null
            ? `${controlId}-${effectiveActive}`
            : undefined
        }
        aria-label={ariaLabel}
        disabled={disabled}
        className={`group/trigger relative m-0 inline-flex cursor-pointer touch-manipulation items-center justify-between gap-2 border border-slate-300 pr-3 pl-3.5 text-left leading-none font-medium shadow-2xs outline-none select-none [-webkit-tap-highlight-color:transparent] [font-family:inherit] [height:var(--gs-chip)] [border-radius:var(--gs-radius)] [background:var(--gs-surface)] [color:var(--gs-text)] [font-size:var(--gs-font)] [transition:background-color_120ms_ease,border-color_120ms_ease,scale_160ms_cubic-bezier(0.23,1,0.32,1)] hover:border-primary-300 focus-visible:border-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 disabled:cursor-not-allowed enabled:active:scale-[0.985] aria-expanded:border-primary-700 aria-expanded:[background:color-mix(in_srgb,var(--gs-highlight)_35%,var(--gs-surface))] motion-reduce:enabled:active:scale-100 motion-reduce:[transition:background-color_120ms_ease] [@media(hover:hover)_and_(pointer:fine)]:enabled:hover:[background:color-mix(in_srgb,var(--gs-highlight)_28%,var(--gs-surface))] ${
          fullWidth ? "w-full min-w-0" : "min-w-[min(148px,var(--gs-menu-w))]"
        }`}
        onPointerDown={(e) => {
          if (e.button !== 0 || disabled) return;
          e.currentTarget.focus({ preventScroll: true });
          if (effectivePhase === "open") close("pop");
          else open(false);
        }}
        onClick={(e) => {
          if (e.detail !== 0) return;
          if (effectivePhase === "open") close("instant");
          else open(true);
        }}
        onKeyDown={onTriggerKey}
      >
        <span
          className="min-w-0 flex-1 truncate data-[empty]:text-slate-500 group-data-[swap]:animate-[gs-swap_160ms_ease] motion-reduce:group-data-[swap]:animate-none"
          key={current}
          data-empty={selected < 0 ? "" : undefined}
        >
          {selected >= 0 ? items[selected].label : placeholder}
        </span>
        <span
          className="inline-flex shrink-0 text-primary-800/80 [transition:transform_200ms_cubic-bezier(0.23,1,0.32,1)] group-aria-expanded/trigger:rotate-180 motion-reduce:transition-none"
          aria-hidden="true"
        >
          <HugeiconsIcon icon={ArrowDown01Icon} size={16} strokeWidth={2} />
        </span>
      </button>

      {effectivePhase !== "closed" ? (
        <div
          ref={menuRef}
          className={`absolute z-40 max-h-72 min-w-full scale-95 overflow-y-auto border border-primary-100 p-1.5 opacity-0 shadow-xl shadow-primary-950/12 [border-radius:var(--gs-radius)] [background:var(--gs-surface)] [transform-origin:var(--gs-origin)] [transition:opacity_var(--gs-pop)_cubic-bezier(0.23,1,0.32,1),scale_var(--gs-pop)_cubic-bezier(0.23,1,0.32,1)] motion-reduce:scale-100! data-[state=open]:scale-100 data-[state=open]:opacity-100 data-[state=closed]:pointer-events-none data-[state=closed]:[transition-duration:var(--gs-pop-out)] data-[side=bottom]:top-[calc(100%+6px)] data-[side=top]:bottom-[calc(100%+6px)] data-[align=left]:left-0 data-[align=right]:right-0 motion-reduce:[transform:none]! motion-reduce:[transition:opacity_var(--gs-pop)_ease] motion-reduce:data-[state=closed]:[transition-duration:var(--gs-pop-out)] ${
            fullWidth ? "w-full" : "[width:var(--gs-menu-w)]"
          }`}
          data-state="open"
          data-side={side}
          data-align={align}
        >
          <div
            id={`${controlId}-list`}
            role="listbox"
            aria-label={ariaLabel ?? "Pilihan"}
            className="group/list relative grid touch-pan-y gap-[2px]"
            data-live={effectiveActive !== null ? "" : undefined}
            onPointerOver={onListOver}
            onPointerLeave={() => {
              if (!scrub.current && !rememberPosition) setActive(null);
            }}
            onPointerDown={onListDown}
            onPointerMove={onListMove}
            onPointerUp={onListUp}
            onPointerCancel={onListUp}
            onLostPointerCapture={onListUp}
          >
            <span
              ref={pillRef}
              className="pointer-events-none absolute top-0 right-0 left-0 opacity-0 [height:var(--gs-row)] [border-radius:var(--gs-inner-radius)] [background:var(--gs-highlight)] [transition:transform_var(--gs-glide)_cubic-bezier(0.23,1,0.32,1),opacity_150ms_ease] motion-reduce:[transition:opacity_150ms_ease]"
              aria-hidden="true"
            />
            {items.map((it, i) => (
              <div
                key={it.value}
                id={`${controlId}-${i}`}
                role="option"
                aria-selected={i === selected}
                onClick={(e) => {
                  if (e.detail === 0) pick(i, true);
                }}
                data-index={i}
                className="relative z-[1] flex cursor-pointer items-center gap-2 pr-2.5 pl-3 select-none [-webkit-tap-highlight-color:transparent] [height:var(--gs-row)] [border-radius:var(--gs-inner-radius)] [color:var(--gs-text)] [font-size:var(--gs-font)] [transition:background-color_150ms_ease] aria-selected:font-semibold aria-selected:text-primary-900 aria-selected:[background:color-mix(in_srgb,var(--gs-highlight)_65%,transparent)] group-data-[live]/list:aria-selected:bg-transparent"
              >
                <span className="min-w-0 flex-1 truncate">{it.label}</span>
                {showTags && it.tag ? (
                  <span className="shrink-0 rounded-md bg-primary-50 px-1.5 py-0.5 text-[11px] leading-tight font-medium text-primary-800 ring-1 ring-primary-100">
                    {it.tag}
                  </span>
                ) : null}
                <span
                  className="invisible inline-flex shrink-0 [color:var(--gs-accent)] data-[on]:visible"
                  data-on={i === selected ? "" : undefined}
                  aria-hidden="true"
                >
                  <HugeiconsIcon
                    icon={Tick02Icon}
                    size={16}
                    strokeWidth={2.4}
                  />
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default GlideSelect;
