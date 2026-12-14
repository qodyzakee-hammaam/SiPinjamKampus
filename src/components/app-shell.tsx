"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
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
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
        <Link
          href="/katalog"
          className="flex items-center gap-2 font-bold text-primary-800"
        >
          <PackageOpen aria-hidden="true" className="size-5" />
          <span>SiPinjam Kampus</span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-900">
            {roleNames[user.role]}
          </span>
          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="btn btn-outline size-11 p-0"
          >
            {mobileMenuOpen ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <Menu aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile expandable menu */}
      {mobileMenuOpen ? (
        <div
          id="mobile-navigation"
          className="max-h-[calc(100svh-4rem)] overflow-y-auto border-b border-slate-200 bg-white px-4 pt-4 pb-20 md:hidden"
        >
          <div className="mb-3 border-b border-slate-100 pb-3">
            <p className="text-sm font-semibold text-slate-900">
              {user.name ?? user.email ?? "Pengguna"}
            </p>
            <p className="text-xs text-slate-600">{roleNames[user.role]}</p>
          </div>
          <nav aria-label="Menu utama seluler" className="grid gap-1">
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
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium ${
                        active
                          ? "bg-primary-800 text-white"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <Icon aria-hidden="true" className="size-4" />
                      <span>{section.title}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
          <form action={logoutAction} className="mt-4">
            <button type="submit" className="btn btn-outline w-full">
              <LogOut aria-hidden="true" className="size-4" />
              <span>Keluar</span>
            </button>
          </form>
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
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white md:hidden"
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
