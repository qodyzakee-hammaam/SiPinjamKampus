import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  return (
    <AuthShell
      title="Masuk ke akun kampus"
      description="Gunakan email kampus dan kata sandi yang terdaftar di sistem."
      footer={
        <>
          Belum punya akun?{" "}
          <Link
            href="/daftar"
            className="font-medium text-primary-800 underline underline-offset-4 hover:text-primary-900"
          >
            Daftar sekarang
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
