import { z } from "zod";

const optionalTrimmed = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} maksimal ${max} karakter.`)
    .nullish()
    .transform((value) => (value && value.length > 0 ? value : null));

const safeMediaUrl = z
  .string()
  .trim()
  .nullish()
  .transform((value) => (value && value.length > 0 ? value : null))
  .refine(
    (value) =>
      value === null ||
      value.startsWith("/api/uploads/") ||
      value.startsWith("https://"),
    "URL foto harus berupa alamat unggahan yang sah.",
  );

export const itemSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nama barang minimal 2 karakter.")
      .max(120, "Nama barang maksimal 120 karakter."),
    categoryId: z.string().trim().min(1, "Kategori wajib dipilih."),
    description: optionalTrimmed(1000, "Deskripsi"),
    photoUrl: safeMediaUrl,
    location: optionalTrimmed(120, "Lokasi"),
    totalStock: z.coerce
      .number()
      .int("Total stok harus bilangan bulat.")
      .min(0, "Total stok tidak boleh negatif.")
      .max(10000, "Total stok maksimal 10.000 unit."),
    unavailableStock: z.coerce
      .number()
      .int("Stok tidak tersedia harus bilangan bulat.")
      .min(0, "Stok tidak tersedia tidak boleh negatif.")
      .max(10000, "Stok tidak tersedia maksimal 10.000 unit.")
      .default(0),
    status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
  })
  .refine((data) => data.unavailableStock <= data.totalStock, {
    message: "Stok tidak tersedia tidak boleh melebihi total stok.",
    path: ["unavailableStock"],
  });

export const stockAdjustmentSchema = z.object({
  unavailableStock: z.coerce
    .number()
    .int("Jumlah stok tidak tersedia harus bilangan bulat.")
    .min(0, "Jumlah stok tidak tersedia tidak boleh negatif.")
    .max(10000, "Jumlah maksimal 10.000 unit."),
  reason: z
    .string()
    .trim()
    .min(3, "Alasan penyesuaian minimal 3 karakter.")
    .max(500, "Alasan penyesuaian maksimal 500 karakter."),
});

export type ItemInput = z.infer<typeof itemSchema>;
export type StockAdjustmentInput = z.infer<typeof stockAdjustmentSchema>;
