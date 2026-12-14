import { z } from "zod";

const wibDatePattern = /^\d{4}-\d{2}-\d{2}$/;

function isValidWibDate(value: string): boolean {
  if (!wibDatePattern.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

const olderThanDaysSchema = z.object({
  mode: z.literal("older_than_days"),
  days: z.coerce
    .number()
    .int("Jumlah hari harus bilangan bulat.")
    .min(1, "Minimal retensi 1 hari.")
    .max(3650, "Maksimal retensi 3.650 hari (10 tahun)."),
});

const dateRangeSchema = z
  .object({
    mode: z.literal("date_range"),
    from: z
      .string()
      .trim()
      .refine(isValidWibDate, "Tanggal awal tidak valid (YYYY-MM-DD)."),
    to: z
      .string()
      .trim()
      .refine(isValidWibDate, "Tanggal akhir tidak valid (YYYY-MM-DD)."),
  })
  .refine((value) => value.from <= value.to, {
    path: ["to"],
    message: "Tanggal akhir harus sama atau setelah tanggal awal.",
  });

export const pruneAuditLogsSchema = z.union([
  olderThanDaysSchema,
  dateRangeSchema,
]);

export type PruneAuditLogsInput = z.infer<typeof pruneAuditLogsSchema>;
