"use server";

import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { signIn } from "@/auth";
import { clientIdentifier, isRateLimited } from "@/lib/rate-limit";
import { toServiceErrorShape } from "@/server/services/errors";
import { registerUser } from "@/server/services/user-service";

export async function register(_previousError: string, formData: FormData) {
  const input = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  };

  const ip = clientIdentifier(await headers(), input.email.toLowerCase());
  let limited: boolean;
  try {
    limited = await isRateLimited("register-ip", ip, 5);
  } catch {
    return "Layanan sementara tidak tersedia. Silakan coba lagi.";
  }
  if (limited) {
    return "Terlalu banyak percobaan pendaftaran. Coba lagi dalam satu menit.";
  }

  try {
    await registerUser(input);
  } catch (error) {
    return toServiceErrorShape(error).message;
  }

  try {
    await signIn("credentials", {
      email: input.email,
      password: input.password,
      redirectTo: "/katalog",
    });
    return "";
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    return "Akun berhasil dibuat, tetapi gagal masuk otomatis. Silakan masuk dari halaman login.";
  }
}
