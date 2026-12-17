import { z } from "zod";
import { PASSWORD_MIN_LENGTH } from "@/lib/validators/password";

export const LOGIN_PASSWORD_MAX_LENGTH = 1024;

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email kampus wajib diisi.")
    .toLowerCase()
    .pipe(z.email("Format email kampus tidak valid.").max(254)),
  password: z
    .string()
    .min(1, "Kata sandi wajib diisi.")
    .refine(
      (value) => value.trim().length > 0,
      "Kata sandi tidak boleh hanya berisi spasi.",
    )
    .min(
      PASSWORD_MIN_LENGTH,
      `Kata sandi minimal ${PASSWORD_MIN_LENGTH} karakter.`,
    )
    .max(
      LOGIN_PASSWORD_MAX_LENGTH,
      `Kata sandi maksimal ${LOGIN_PASSWORD_MAX_LENGTH} karakter.`,
    ),
});

export type LoginInput = z.infer<typeof loginSchema>;
