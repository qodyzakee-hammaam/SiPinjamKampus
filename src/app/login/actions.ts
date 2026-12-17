"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import { signIn, signOut } from "@/auth";
import { loginSchema } from "@/lib/validators/auth";

export interface LoginActionState {
  error: string;
  fieldErrors: Partial<Record<"email" | "password", string>>;
}

function getSafeCallbackUrl(rawValue: FormDataEntryValue | null): string {
  if (typeof rawValue !== "string") return "/katalog";
  const trimmed = rawValue.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  return "/katalog";
}

export async function login(
  _previousState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const redirectTo = getSafeCallbackUrl(formData.get("callbackUrl"));

  const parsed = loginSchema.safeParse({ email, password });
  if (!parsed.success) {
    const flattened = parsed.error.flatten().fieldErrors;
    return {
      error: "Periksa kembali email dan kata sandi yang dimasukkan.",
      fieldErrors: {
        email: flattened.email?.[0],
        password: flattened.password?.[0],
      },
    };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo,
    });
    return { error: "", fieldErrors: {} };
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    if (error instanceof CredentialsSignin) {
      if (error.code === "rate_limited") {
        return {
          error: "Terlalu banyak percobaan masuk. Coba lagi dalam satu menit.",
          fieldErrors: {},
        };
      }
      if (error.code === "temporarily_unavailable") {
        return {
          error: "Layanan masuk sementara tidak tersedia. Silakan coba lagi.",
          fieldErrors: {},
        };
      }
      return {
        error: "Email atau kata sandi tidak sesuai, atau akun tidak aktif.",
        fieldErrors: {},
      };
    }
    return { error: "Gagal masuk. Silakan coba lagi.", fieldErrors: {} };
  }
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
