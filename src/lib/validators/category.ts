import { z } from "zod";

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama kategori minimal 2 karakter.")
    .max(80, "Nama kategori maksimal 80 karakter."),
  maxDurationDays: z.coerce
    .number()
    .int("Durasi maksimum harus bilangan bulat.")
    .min(1, "Durasi maksimum minimal 1 hari.")
    .max(90, "Durasi maksimum maksimal 90 hari."),
  maxQuantity: z.coerce
    .number()
    .int("Jumlah maksimum harus bilangan bulat.")
    .min(1, "Jumlah maksimum minimal 1 unit.")
    .max(500, "Jumlah maksimum maksimal 500 unit."),
  requiresApproval: z.boolean().default(false),
  requiresDocument: z.boolean().default(false),
});

export type CategoryInput = z.infer<typeof categorySchema>;
