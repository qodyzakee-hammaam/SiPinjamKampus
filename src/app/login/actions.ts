"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import { signIn, signOut } from "@/auth";

function getSafeCallbackUrl(rawValue: FormDataEntryValue | null): string {
  if (typeof rawValue !== "string") return "/katalog";
  const trimmed = rawValue.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  return "/katalog";
}

export async function login(_previousError: string, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const redirectTo = getSafeCallbackUrl(formData.get("callbackUrl"));

  if (!email || !password) {
    return "Email kampus dan kata sandi wajib diisi.";
  }

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo,
    });
    return "";
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    if (error instanceof CredentialsSignin) {
      if (error.code === "rate_limited") {
        return "Terlalu banyak percobaan masuk. Coba lagi dalam satu menit.";
      }
      if (error.code === "temporarily_unavailable") {
        return "Layanan masuk sementara tidak tersedia. Silakan coba lagi.";
      }
      return "Email atau kata sandi tidak sesuai, atau akun tidak aktif.";
    }
    return "Gagal masuk. Silakan coba lagi.";
  }
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
