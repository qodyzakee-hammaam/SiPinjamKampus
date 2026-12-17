"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, LogIn, Menu, PackageOpen, X } from "lucide-react";

export interface LandingNavSection {
  id: string;
  label: string;
}

const DEFAULT_SECTIONS: LandingNavSection[] = [
  { id: "beranda", label: "Beranda" },
  { id: "kategori", label: "Kategori" },
  { id: "alur", label: "Alur" },
];

export function LandingNavbar({
  sections = DEFAULT_SECTIONS,
}: {
  sections?: LandingNavSection[];
}) {
  const [isCondensed, setIsCondensed] = useState(false);
  const [activeId, setActiveId] = useState<string>(
    sections[0]?.id ?? "beranda",
  );
  const [scrollProgress, setScrollProgress] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navListRef = useRef<HTMLDivElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({ left: 0, width: 0, ready: false });

  const syncIndicator = useCallback(() => {
    const activeLink = linkRefs.current[activeId];
    const container = navListRef.current;
    if (!activeLink || !container) return;

    const containerRect = container.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    setIndicator({
      left: linkRect.left - containerRect.left,
      width: linkRect.width,
      ready: true,
    });
  }, [activeId]);

  useEffect(() => {
    const updateOnScroll = () => {
      const y = window.scrollY;
      setIsCondensed(y > 36);

      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
      setScrollProgress(ratio);

      // Scroll-spy: determine which section is currently active in the viewport.
      const offset = 150;
      const atBottom =
        window.innerHeight + y >= document.documentElement.scrollHeight - 24;

      if (atBottom && sections.length > 0) {
        setActiveId(sections[sections.length - 1].id);
        return;
      }

      let current = sections[0]?.id ?? "beranda";
      for (const section of sections) {
        const el = document.getElementById(section.id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        if (top <= offset) {
          current = section.id;
        }
      }
      setActiveId(current);
    };

    updateOnScroll();
    window.addEventListener("scroll", updateOnScroll, { passive: true });
    window.addEventListener("resize", updateOnScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateOnScroll);
      window.removeEventListener("resize", updateOnScroll);
    };
  }, [sections]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(syncIndicator);
    const container = navListRef.current;
    if (!container || typeof ResizeObserver === "undefined") {
      return () => window.cancelAnimationFrame(frame);
    }

    const observer = new ResizeObserver(() => {
      syncIndicator();
    });
    observer.observe(container);
    window.addEventListener("resize", syncIndicator);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", syncIndicator);
    };
  }, [syncIndicator, isCondensed]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const handleSectionClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string,
  ) => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (sectionId === "beranda") {
      event.preventDefault();
      setActiveId(sectionId);
      setMobileOpen(false);
      window.scrollTo({
        top: 0,
        behavior: prefersReduced ? "auto" : "smooth",
      });
      window.history.replaceState(null, "", "#beranda");
      return;
    }

    const target = document.getElementById(sectionId);
    if (!target) return;
    event.preventDefault();
    setActiveId(sectionId);
    setMobileOpen(false);
    target.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "start",
    });
    window.history.replaceState(null, "", `#${sectionId}`);
  };

  const activeSection =
    sections.find((item) => item.id === activeId) ?? sections[0];

  return (
    <header
      data-condensed={isCondensed ? "true" : "false"}
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ease-out motion-reduce:transition-none ${
        isCondensed ? "px-3 pt-3 sm:px-6" : "px-0 pt-0"
      }`}
    >
      <div
        className={`relative mx-auto overflow-hidden transition-all duration-300 ease-out motion-reduce:transition-none ${
          isCondensed
            ? "max-w-3xl rounded-full border border-primary-200/90 bg-white/92 px-3 py-1.5 shadow-lg shadow-primary-950/10 ring-1 ring-primary-900/5 backdrop-blur-lg sm:px-4"
            : "max-w-full rounded-none border-b border-primary-100/80 bg-white/88 px-5 py-3 shadow-none backdrop-blur-md sm:px-8"
        }`}
      >
        <div
          className={`mx-auto flex items-center justify-between gap-3 transition-all duration-300 ease-out motion-reduce:transition-none ${
            isCondensed ? "max-w-3xl" : "max-w-6xl"
          }`}
        >
          {/* Brand mark */}
          <Link
            href="#beranda"
            onClick={(event) => handleSectionClick(event, "beranda")}
            className="group flex shrink-0 items-center gap-2.5 rounded-full text-primary-800 transition hover:text-primary-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
          >
            <span
              className={`flex items-center justify-center rounded-full bg-primary-50 text-primary-800 ring-1 ring-primary-100 transition-all duration-300 group-hover:scale-105 group-hover:bg-primary-800 group-hover:text-white group-hover:ring-primary-800 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${
                isCondensed ? "size-8" : "size-9"
              }`}
            >
              <PackageOpen
                aria-hidden="true"
                className={isCondensed ? "size-4" : "size-5"}
              />
            </span>
            <span
              className={`font-bold tracking-tight transition-all duration-300 ${
                isCondensed ? "text-sm sm:text-[15px]" : "text-base"
              }`}
            >
              SiPinjam
              <span className={isCondensed ? "hidden sm:inline" : "inline"}>
                {" "}
                Kampus
              </span>
            </span>
          </Link>

          {/* Desktop scroll-spy pill track */}
          <nav
            aria-label="Navigasi bagian halaman"
            className="hidden items-center md:flex"
          >
            <div
              ref={navListRef}
              className="relative flex items-center rounded-full border border-primary-100/90 bg-primary-50/80 p-1"
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-primary-800 shadow-xs transition-[transform,width,opacity] duration-300 ease-out motion-reduce:transition-none ${
                  indicator.ready ? "opacity-100" : "opacity-0"
                }`}
                style={{
                  transform: `translate3d(${indicator.left}px, 0, 0)`,
                  width: `${indicator.width}px`,
                }}
              />
              {sections.map((section) => {
                const isActive = section.id === activeId;
                return (
                  <a
                    key={section.id}
                    ref={(node) => {
                      linkRefs.current[section.id] = node;
                    }}
                    href={`#${section.id}`}
                    aria-current={isActive ? "location" : undefined}
                    onClick={(event) => handleSectionClick(event, section.id)}
                    className={`relative z-10 inline-flex min-h-9 items-center rounded-full px-3.5 text-xs font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 ${
                      isActive
                        ? "text-white"
                        : "text-slate-600 hover:text-primary-800"
                    }`}
                  >
                    {section.label}
                  </a>
                );
              })}
            </div>
          </nav>

          {/* Mobile active section pill indicator */}
          <div className="flex items-center md:hidden">
            {activeSection ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-100 bg-primary-50 px-2.5 py-1 text-[11px] font-semibold text-primary-800">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-primary-800"
                />
                {activeSection.label}
              </span>
            ) : null}
          </div>

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/login"
              className={`group hidden items-center justify-center gap-1.5 rounded-full border border-primary-200/90 bg-white/95 font-semibold text-primary-900 shadow-2xs transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-primary-600/60 hover:bg-primary-50 hover:text-primary-950 hover:shadow-sm hover:shadow-primary-900/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 active:translate-y-0 active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:inline-flex ${
                isCondensed
                  ? "min-h-9 px-3.5 text-xs"
                  : "min-h-10 px-4 text-xs sm:text-sm"
              }`}
            >
              <LogIn
                aria-hidden="true"
                className="size-3.5 text-primary-700 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
              />
              <span>Masuk</span>
            </Link>
            <Link
              href="/daftar"
              className={`group relative hidden items-center justify-center gap-1.5 overflow-hidden rounded-full bg-linear-to-r from-primary-800 via-primary-600 to-primary-800 bg-[length:200%_100%] bg-left font-semibold text-white shadow-md shadow-primary-900/20 ring-1 ring-primary-700/60 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-right hover:shadow-lg hover:shadow-primary-800/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 active:translate-y-0 active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:inline-flex ${
                isCondensed
                  ? "min-h-9 px-4 text-xs"
                  : "min-h-10 px-5 text-xs sm:text-sm"
              }`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/25 to-transparent transition-transform duration-500 ease-out group-hover:translate-x-full motion-reduce:hidden"
              />
              <span className="relative z-10">Daftar</span>
              <ArrowRight
                aria-hidden="true"
                className="relative z-10 size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
              />
            </Link>

            <button
              type="button"
              aria-label={
                mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"
              }
              aria-expanded={mobileOpen}
              aria-controls="landing-mobile-nav"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex size-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 md:hidden"
            >
              {mobileOpen ? (
                <X aria-hidden="true" className="size-4" />
              ) : (
                <Menu aria-hidden="true" className="size-4" />
              )}
            </button>
          </div>
        </div>

        {/* Scroll progress hairline along bottom edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-primary-100/60"
        >
          <div
            className="h-full origin-left bg-primary-800 transition-transform duration-150 ease-out motion-reduce:transition-none"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>
      </div>

      {/* Mobile collapsible navigation sheet */}
      {mobileOpen ? (
        <>
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 -z-10 bg-primary-950/30 backdrop-blur-[2px] md:hidden"
          />
          <div
            id="landing-mobile-nav"
            className={`inline-edit-enter relative mx-auto mt-2 overflow-hidden rounded-2xl border border-primary-100 bg-white/96 p-3 shadow-xl shadow-primary-950/15 backdrop-blur-lg md:hidden ${
              isCondensed ? "max-w-3xl" : "mx-3"
            }`}
          >
            <nav
              aria-label="Navigasi bagian halaman ponsel"
              className="grid gap-1"
            >
              {sections.map((section) => {
                const isActive = section.id === activeId;
                return (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    aria-current={isActive ? "location" : undefined}
                    onClick={(event) => handleSectionClick(event, section.id)}
                    className={`flex min-h-11 items-center justify-between rounded-xl px-3.5 text-sm font-semibold transition ${
                      isActive
                        ? "bg-primary-800 text-white"
                        : "text-slate-700 hover:bg-primary-50 hover:text-primary-900"
                    }`}
                  >
                    <span>{section.label}</span>
                    {isActive ? (
                      <span
                        aria-hidden="true"
                        className="size-2 rounded-full bg-primary-200"
                      />
                    ) : null}
                  </a>
                );
              })}
            </nav>

            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-primary-200 bg-white px-4 text-sm font-semibold text-primary-900 transition hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
              >
                <LogIn aria-hidden="true" className="size-4 text-primary-700" />
                <span>Masuk</span>
              </Link>
              <Link
                href="/daftar"
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-linear-to-r from-primary-800 to-primary-600 px-4 text-sm font-semibold text-white shadow-sm shadow-primary-900/20 transition hover:from-primary-900 hover:to-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
              >
                <span>Daftar</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>
        </>
      ) : null}
    </header>
  );
}
