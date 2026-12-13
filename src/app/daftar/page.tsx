import Link from "next/link";
import { PackageOpen } from "lucide-react";
import { RegisterForm } from "@/components/register-form";

export default function RegisterPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-xs">
        <div className="flex items-center gap-2 text-primary-800">
          <PackageOpen aria-hidden="true" className="size-6" />
          <span className="font-semibold">SiPinjam Kampus</span>
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          Daftar akun kampus
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Gunakan email kampus untuk membuat akun peminjam. Peran lain diatur
          oleh admin.
        </p>
        <RegisterForm />
        <p className="mt-6 text-center text-sm text-slate-600">
          Sudah punya akun?{" "}
          <Link
            href="/login"
            className="font-medium text-primary-800 underline underline-offset-4 hover:text-primary-900"
          >
            Masuk
          </Link>
        </p>
        <p className="mt-2 text-center text-sm text-slate-600">
          <Link
            href="/"
            className="font-medium text-primary-800 underline underline-offset-4 hover:text-primary-900"
          >
            Kembali ke halaman awal
          </Link>
        </p>
      </div>
    </main>
  );
}
