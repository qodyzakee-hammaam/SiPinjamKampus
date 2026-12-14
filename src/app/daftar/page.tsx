import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/register-form";

export default function RegisterPage() {
  return (
    <AuthShell
      title="Daftar akun kampus"
      description="Gunakan email kampus untuk membuat akun peminjam. Peran lain diatur oleh admin."
      footer={
        <>
          Sudah punya akun?{" "}
          <Link
            href="/login"
            className="font-medium text-primary-800 underline underline-offset-4 hover:text-primary-900"
          >
            Masuk
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
