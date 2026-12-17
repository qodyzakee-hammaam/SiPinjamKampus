import { z } from "zod";
import { strongPasswordSchema } from "@/lib/validators/password";

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} maksimal ${max} karakter.`)
    .nullish()
    .transform((value) => (value && value.length > 0 ? value : null));

export const userRoleEnum = z.enum(["BORROWER", "OFFICER", "ADMIN"]);

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama pengguna minimal 2 karakter.")
    .max(100, "Nama pengguna maksimal 100 karakter."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Format email tidak valid.").max(254)),
  password: strongPasswordSchema,
  identityNo: optionalText(50, "NIM/NIP"),
  organization: optionalText(120, "Unit/Organisasi"),
  role: userRoleEnum.default("BORROWER"),
  isActive: z.boolean().default(true),
});

export const registerSchema = createUserSchema
  .pick({ name: true, email: true, password: true })
  .extend({
    confirmPassword: z.string().min(1, "Konfirmasi kata sandi wajib diisi."),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Konfirmasi kata sandi tidak sama.",
    path: ["confirmPassword"],
  });

export const updateUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama pengguna minimal 2 karakter.")
    .max(100, "Nama pengguna maksimal 100 karakter."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Format email tidak valid.").max(254)),
  password: z
    .string()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined))
    .superRefine((value, ctx) => {
      if (value === undefined) return;
      const parsed = strongPasswordSchema.safeParse(value);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          ctx.addIssue({
            code: "custom",
            message: issue.message,
          });
        }
      }
    }),
  identityNo: optionalText(50, "NIM/NIP"),
  organization: optionalText(120, "Unit/Organisasi"),
  role: userRoleEnum,
  isActive: z.boolean(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
