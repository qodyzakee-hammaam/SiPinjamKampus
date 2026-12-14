import Link from "next/link";
import { PackageOpen } from "lucide-react";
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
    <div className="min-h-screen bg-linear-to-b from-primary-50 via-white to-white">
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-5 px-5 py-10 sm:px-6 sm:py-16">
        <BackLink href="/">Kembali ke beranda</BackLink>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <Link
            href="/"
            className="flex w-fit items-center gap-2 rounded-md text-primary-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
          >
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary-50">
              <PackageOpen aria-hidden="true" className="size-5" />
            </span>
            <span className="font-semibold">SiPinjam Kampus</span>
          </Link>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="mt-2 text-sm text-slate-600">{description}</p>
          {children}
          <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            {footer}
          </p>
        </div>
      </main>
    </div>
  );
}
