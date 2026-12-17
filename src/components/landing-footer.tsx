"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { PackageOpen } from "lucide-react";

interface FooterLinkItem {
  label: string;
  href: string;
  anchorId?: string;
  emphasis?: boolean;
}

const FOOTER_LINKS: FooterLinkItem[] = [
  { label: "Beranda", href: "#beranda", anchorId: "beranda" },
  { label: "Kategori", href: "#kategori", anchorId: "kategori" },
  { label: "Alur", href: "#alur", anchorId: "alur" },
  { label: "Masuk", href: "/login" },
  { label: "Daftar", href: "/daftar", emphasis: true },
];

export function LandingFooter() {
  const navRef = useRef<HTMLDivElement | null>(null);
  const [underline, setUnderline] = useState<{
    x: number;
    y: number;
    width: number;
    visible: boolean;
  }>({ x: 0, y: 0, width: 0, visible: false });

  const moveUnderlineTo = useCallback((el: HTMLElement) => {
    const container = navRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    const linkRect = el.getBoundingClientRect();
    setUnderline({
      x: linkRect.left - containerRect.left,
      y: linkRect.bottom - containerRect.top - 2,
      width: linkRect.width,
      visible: true,
    });
  }, []);

  const hideUnderline = useCallback(() => {
    setUnderline((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, []);

  const handleAnchorClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    anchorId?: string,
  ) => {
    if (!anchorId) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (anchorId === "beranda") {
      event.preventDefault();
      window.scrollTo({
        top: 0,
        behavior: prefersReduced ? "auto" : "smooth",
      });
      window.history.replaceState(null, "", "#beranda");
      return;
    }

    const target = document.getElementById(anchorId);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "start",
    });
    window.history.replaceState(null, "", `#${anchorId}`);
  };

  return (
    <footer className="border-t border-primary-100/90 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-6 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2.5 text-sm">
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary-50 text-primary-800 ring-1 ring-primary-100">
            <PackageOpen aria-hidden="true" className="size-4" />
          </span>
          <span className="font-bold tracking-tight text-primary-900">
            SiPinjam Kampus
          </span>
          <span aria-hidden="true" className="hidden text-slate-300 sm:inline">
            ·
          </span>
          <span className="text-slate-600">
            Layanan fasilitas kampus Paramadina
          </span>
        </div>

        <nav aria-label="Navigasi footer">
          <div
            ref={navRef}
            onMouseLeave={hideUnderline}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                hideUnderline();
              }
            }}
            className="relative flex flex-wrap items-center gap-x-6 gap-y-1"
          >
            <span
              aria-hidden="true"
              data-testid="footer-gliding-underline"
              className={`pointer-events-none absolute top-0 left-0 h-0.5 rounded-full bg-primary-800 transition-[transform,width,opacity] duration-300 ease-out motion-reduce:transition-none ${
                underline.visible ? "opacity-100" : "opacity-0"
              }`}
              style={{
                transform: `translate3d(${underline.x}px, ${underline.y}px, 0)`,
                width: `${underline.width}px`,
              }}
            />

            {FOOTER_LINKS.map((item) => {
              const linkClass = item.emphasis
                ? "relative inline-flex min-h-10 items-center py-1.5 text-sm font-semibold text-primary-800 transition-colors hover:text-primary-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-700"
                : "relative inline-flex min-h-10 items-center py-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-primary-800 focus-visible:text-primary-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-700";

              if (item.anchorId) {
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={(event) => handleAnchorClick(event, item.anchorId)}
                    onMouseEnter={(event) =>
                      moveUnderlineTo(event.currentTarget)
                    }
                    onFocus={(event) => moveUnderlineTo(event.currentTarget)}
                    className={linkClass}
                  >
                    {item.label}
                  </a>
                );
              }

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onMouseEnter={(event) => moveUnderlineTo(event.currentTarget)}
                  onFocus={(event) => moveUnderlineTo(event.currentTarget)}
                  className={linkClass}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </footer>
  );
}
