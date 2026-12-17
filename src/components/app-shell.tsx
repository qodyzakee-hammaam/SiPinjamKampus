"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  Boxes,
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  LogOut,
  Menu,
  PackageOpen,
  PlusCircle,
  Shield,
  Store,
  X,
} from "lucide-react";
import type { Role } from "@/generated/prisma/enums";
import { RealtimeSync } from "@/components/realtime-sync";
import {
  getAllowedSections,
  getSectionGroups,
  roleNames,
} from "@/lib/auth/rbac";

const sectionIcons: Record<string, typeof Store> = {
  katalog: Store,
  pengajuan: PlusCircle,
  "peminjaman-saya": ClipboardList,
  dashboard: BarChart3,
  persetujuan: CheckSquare,
  petugas: ClipboardCheck,
  barang: Boxes,
  admin: Shield,
};

interface AppShellProps {
  user: {
    name?: string | null;
    email?: string | null;
    role: Role;
  };
  logoutAction: () => Promise<void>;
  children: React.ReactNode;
}

export function AppShell({ user, logoutAction, children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const allowedSections = getAllowedSections(user.role);
  const sectionGroups = getSectionGroups(user.role);
  const primaryMobileSections = allowedSections.slice(0, 4);

  const isActive = (sectionPath: string) =>
    pathname === `/${sectionPath}` || pathname.startsWith(`/${sectionPath}/`);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <RealtimeSync />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary-800 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Langsung ke konten utama
      </a>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-primary-100/90 bg-white/92 px-4 py-3 backdrop-blur-md md:hidden">
        <Link
          href="/katalog"
          className="flex items-center gap-2 font-bold text-primary-800"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-primary-50 text-primary-800 ring-1 ring-primary-100">
            <PackageOpen aria-hidden="true" className="size-4" />
          </span>
          <span className="tracking-tight">SiPinjam Kampus</span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-primary-100 bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-900">
            {roleNames[user.role]}
          </span>
          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex size-11 items-center justify-center rounded-full border border-primary-200/90 bg-white text-primary-900 shadow-2xs transition hover:border-primary-600/60 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 active:scale-95"
          >
            {mobileMenuOpen ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <Menu aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>
      </header>

      {/* Instant fixed slide-over mobile navigation drawer (opens at any scroll position) */}
      {mobileMenuOpen ? (
        <div
          id="mobile-navigation"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi seluler"
          className="fixed inset-0 z-50 md:hidden"
        >
          {/* Frosted backdrop — tap outside to close */}
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-primary-950/45 backdrop-blur-xs transition-opacity"
          />

          {/* Slide-over drawer panel */}
          <div className="drawer-enter fixed inset-y-0 right-0 flex w-[min(20.5rem,88vw)] flex-col overflow-hidden bg-white shadow-2xl shadow-primary-950/30">
            {/* Brand gradient banner header */}
            <div className="relative overflow-hidden bg-linear-to-br from-primary-950 via-[#0e3f5e] to-primary-800 px-5 pt-4 pb-5 text-white">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 size-36 rounded-full bg-primary-300/20 blur-2xl"
              />
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-bold tracking-tight">
                  <span className="flex size-8 items-center justify-center rounded-full bg-white/12 ring-1 ring-white/20">
                    <PackageOpen aria-hidden="true" className="size-4" />
                  </span>
                  <span>SiPinjam Kampus</span>
                </span>
                <button
                  type="button"
                  aria-label="Tutup menu"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex size-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <X aria-hidden="true" className="size-5" />
                </button>
              </div>

              <div className="relative z-10 mt-4 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
                <p className="truncate text-sm font-semibold text-white">
                  {user.name ?? user.email ?? "Pengguna"}
                </p>
                {user.email && user.name ? (
                  <p className="truncate text-xs text-primary-100/80">
                    {user.email}
                  </p>
                ) : null}
                <span className="mt-1.5 inline-flex rounded-full border border-primary-300/35 bg-primary-800/80 px-2.5 py-0.5 text-[11px] font-semibold text-primary-50">
                  {roleNames[user.role]}
                </span>
              </div>
            </div>

            {/* Scrollable navigation list */}
            <nav
              aria-label="Menu utama seluler"
              className="flex-1 overflow-y-auto px-3 py-3"
            >
              {sectionGroups.map((group) => (
                <div key={group.title} className="mb-2">
                  <p className="px-3 pt-2.5 pb-1 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                    {group.title}
                  </p>
                  <div className="grid gap-1">
                    {group.sections.map((section) => {
                      const Icon = sectionIcons[section.path] ?? Store;
                      const active = isActive(section.path);
                      return (
                        <Link
                          key={section.path}
                          href={`/${section.path}`}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex min-h-11 items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                            active
                              ? "bg-primary-800 text-white shadow-xs shadow-primary-900/20"
                              : "text-slate-700 hover:bg-primary-50 hover:text-primary-900"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon
                              aria-hidden="true"
                              className={`size-4 shrink-0 ${
                                active ? "text-primary-100" : "text-primary-700"
                              }`}
                            />
                            <span>{section.title}</span>
                          </span>
                          {active ? (
                            <span
                              aria-hidden="true"
                              className="size-1.5 rounded-full bg-primary-200"
                            />
                          ) : null}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            {/* Pinned bottom logout bar */}
            <div className="border-t border-slate-100 bg-slate-50/80 p-4">
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 shadow-2xs transition hover:border-red-300 hover:bg-red-50 hover:text-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
                >
                  <LogOut aria-hidden="true" className="size-4" />
                  <span>Keluar</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : null}

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 pb-24 md:grid-cols-[16rem_1fr] md:px-6 md:py-8 md:pb-8">
        {/* Desktop sidebar */}
        <aside className="hidden h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-xs md:sticky md:top-6 md:block">
          <Link
            href="/katalog"
            className="flex items-center gap-2 text-lg font-bold text-primary-800"
          >
            <PackageOpen aria-hidden="true" className="size-6" />
            <span>SiPinjam Kampus</span>
          </Link>
          <div className="mt-4 rounded-lg bg-slate-50 p-3">
            <p className="truncate text-sm font-semibold text-slate-900">
              {user.name ?? user.email ?? "Pengguna"}
            </p>
            <p className="mt-1 inline-block rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-semibold text-primary-900">
              {roleNames[user.role]}
            </p>
          </div>
          <nav aria-label="Menu utama" className="mt-5 grid gap-1">
            {sectionGroups.map((group) => (
              <div key={group.title}>
                <p className="px-3 pt-3 pb-1 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  {group.title}
                </p>
                {group.sections.map((section) => {
                  const Icon = sectionIcons[section.path] ?? Store;
                  const active = isActive(section.path);
                  return (
                    <Link
                      key={section.path}
                      href={`/${section.path}`}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium transition ${
                        active
                          ? "bg-primary-800 text-white"
                          : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <Icon aria-hidden="true" className="size-4 shrink-0" />
                      <span>{section.title}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
          <form
            action={logoutAction}
            className="mt-6 border-t border-slate-100 pt-4"
          >
            <button type="submit" className="btn btn-outline w-full">
              <LogOut aria-hidden="true" className="size-4" />
              <span>Keluar</span>
            </button>
          </form>
        </aside>

        <main id="main-content" className="min-w-0 py-1">
          {children}
        </main>
      </div>

      {/* Mobile bottom quick navigation */}
      <nav
        aria-label="Navigasi bawah seluler"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        {primaryMobileSections.map((section) => {
          const Icon = sectionIcons[section.path] ?? Store;
          const active = isActive(section.path);
          return (
            <Link
              key={section.path}
              href={`/${section.path}`}
              aria-current={active ? "page" : undefined}
              className={`flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium ${
                active ? "text-primary-800" : "text-slate-600"
              }`}
            >
              <Icon aria-hidden="true" className="size-4" />
              <span className="max-w-18 truncate">
                {section.title.split(" ")[0]}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
