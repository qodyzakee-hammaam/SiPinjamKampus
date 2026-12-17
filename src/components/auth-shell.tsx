import Link from "next/link";
import { PackageOpen, ShieldCheck } from "lucide-react";
import { AuthOrbitalPanel } from "@/components/auth-orbital-panel";
import { BackLink } from "@/components/back-link";

export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="flex min-h-svh flex-col justify-center bg-linear-to-b from-primary-50/75 via-white to-white px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 lg:max-w-5xl">
        <div className="flex items-center justify-between gap-3">
          <BackLink href="/">Kembali ke beranda</BackLink>
          <span className="hidden items-center gap-1.5 text-xs font-medium text-slate-500 sm:inline-flex">
            <ShieldCheck
              aria-hidden="true"
              className="size-3.5 text-primary-700"
            />
            Akses resmi @paramadina.ac.id
          </span>
        </div>

        <div className="landing-enter grid overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xl shadow-primary-950/8 lg:grid-cols-[1.02fr_0.98fr]">
          {/* Left half: Clean auth form directly inside the framed split card */}
          <main className="flex flex-col justify-center p-6 sm:p-8 lg:p-10 xl:p-11">
            <Link
              href="/"
              className="flex w-fit items-center gap-2.5 rounded-lg text-primary-800 transition hover:text-primary-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
            >
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary-50 ring-1 ring-primary-100">
                <PackageOpen aria-hidden="true" className="size-5" />
              </span>
              <span className="font-bold tracking-tight">SiPinjam Kampus</span>
            </Link>

            <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-950">
              {title}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {description}
            </p>

            {children}

            <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
              {footer}
            </p>
          </main>

          {/* Right half: Compact orbital trust ring panel */}
          <AuthOrbitalPanel />
        </div>
      </div>
    </div>
  );
}
