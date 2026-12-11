import { z } from "zod";
import { parseWibMinute } from "@/lib/catalog-dates";

const minute = z.string().transform((value, ctx) => {
  const parsed = parseWibMinute(value);
  if (parsed) return parsed;
  ctx.addIssue({code:"custom",message:"Waktu WIB tidak valid."});
  return z.NEVER;
});
export const loanSchema = z.object({
  purpose: z.string().trim().min(1,"Isi tujuan peminjaman.").max(2000,"Tujuan terlalu panjang."),
  eventName: z.string().trim().min(1,"Isi nama kegiatan.").max(200,"Nama kegiatan terlalu panjang."),
  contactPhone: z.string().trim().regex(/^\+?[\d ()-]{6,24}$/, "Nomor kontak tidak valid.").refine(value => value.replace(/\D/g,"").length >= 6,"Nomor kontak tidak valid."),
  documentUrl: z.string().max(2048,"Referensi dokumen terlalu panjang.").optional(),
  pickupAt: minute.refine(date => date.getTime() >= Date.now(), "Waktu pengambilan tidak boleh di masa lalu."),
  dueAt: minute,
  items: z.array(z.object({
    itemId: z.string().min(1,"Pilih barang.").max(128),
    quantity: z.number().int("Jumlah harus bilangan bulat.").positive("Jumlah harus positif.").max(2147483647),
  })).min(1,"Pilih minimal satu barang.").refine(items => new Set(items.map(i=>i.itemId)).size === items.length,"Barang yang sama tidak boleh dicantumkan dua kali."),
}).refine(data => data.dueAt > data.pickupAt, {path:["dueAt"],message:"Waktu kembali harus setelah waktu pengambilan."});
