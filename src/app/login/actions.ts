"use server";

import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { signIn, signOut } from "@/auth";
import { clientIdentifier, isRateLimited } from "@/lib/rate-limit";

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

  const requestHeaders = await headers();
  if (
    await isRateLimited(
      "login",
      clientIdentifier(requestHeaders, email.toLowerCase()),
      10,
    )
  ) {
    return "Terlalu banyak percobaan masuk. Coba lagi dalam satu menit.";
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
    return error.type === "CredentialsSignin"
      ? "Email atau kata sandi tidak sesuai, atau akun tidak aktif."
      : "Gagal masuk. Silakan coba lagi.";
  }
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
