"use server";

import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { signIn } from "@/auth";
import { clientIdentifier, isRateLimited } from "@/lib/rate-limit";
import { toServiceErrorShape } from "@/server/services/errors";
import { registerUser } from "@/server/services/user-service";

export interface RegisterActionState {
  error: string;
  fieldErrors: Partial<
    Record<"name" | "email" | "password" | "confirmPassword", string>
  >;
}

export async function register(
  _previousState: RegisterActionState,
  formData: FormData,
): Promise<RegisterActionState> {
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
    return {
      error: "Layanan sementara tidak tersedia. Silakan coba lagi.",
      fieldErrors: {},
    };
  }
  if (limited) {
    return {
      error:
        "Terlalu banyak percobaan pendaftaran. Coba lagi dalam satu menit.",
      fieldErrors: {},
    };
  }

  try {
    await registerUser(input);
  } catch (error) {
    const shaped = toServiceErrorShape(error);
    return {
      error: shaped.message,
      fieldErrors: {
        name: shaped.fieldErrors?.name?.[0],
        email: shaped.fieldErrors?.email?.[0],
        password: shaped.fieldErrors?.password?.[0],
        confirmPassword: shaped.fieldErrors?.confirmPassword?.[0],
      },
    };
  }

  try {
    await signIn("credentials", {
      email: input.email,
      password: input.password,
      redirectTo: "/katalog",
    });
    return { error: "", fieldErrors: {} };
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    return {
      error:
        "Akun berhasil dibuat, tetapi gagal masuk otomatis. Silakan masuk dari halaman login.",
      fieldErrors: {},
    };
  }
}
