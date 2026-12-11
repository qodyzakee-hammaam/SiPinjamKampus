import { Prisma } from "@/generated/prisma/client";
import type { LoanStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { wibMinute } from "@/lib/catalog-dates";
import { isLoanDocumentForUser } from "@/lib/storage/loan-document";
import { loanSchema } from "@/lib/validators/loan";
import { getAvailability } from "./availability-service";
import { recordAuditLog } from "./audit-service";
import { fromZodError, ServiceError } from "./errors";
import { deliverNotification } from "./notification-delivery";

async function nextCode(tx: Prisma.TransactionClient) {
  const day = wibMinute(new Date()).slice(0,10).replaceAll("-","");
  const prefix = `PJM-${day}-`;
  // Also serialize numbering for bookings that have no inventory rows in common.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(134704672, ${Number(day)}::integer)`;
  const previous = await tx.loan.findFirst({where:{code:{startsWith:prefix}},orderBy:{code:"desc"},select:{code:true}});
  const number = previous ? Number(previous.code.slice(prefix.length))+1 : 1;
  if (number > 9999 || !Number.isInteger(number)) throw new ServiceError("CODE_LIMIT","Nomor pengajuan hari ini tidak tersedia.");
  return prefix + String(number).padStart(4,"0");
}

async function recordChange(tx: Prisma.TransactionClient, loan: {id:string;code:string;borrowerId:string;status:LoanStatus}, type:string, message:string) {
  await recordAuditLog(tx,{actorId:loan.borrowerId,entity:"Loan",entityId:loan.id,action:type,meta:{status:loan.status}});
  return tx.notification.create({data:{userId:loan.borrowerId,type,message:`Peminjaman ${loan.code} ${message}.`},select:{id:true}});
}

async function deliverCommitted(id:string) {
  try {
    await deliverNotification(id);
  } catch {
    // The durable notification remains unsent; a mail failure must not prompt a duplicate booking.
    console.error("Pengiriman notifikasi peminjaman gagal.", id);
  }
}

export async function submitLoan(borrowerId:string, input:unknown) {
  const parsed = loanSchema.safeParse(input);
  if (!parsed.success) throw fromZodError(parsed.error);
  const { items, documentUrl, ...fields } = parsed.data;
  if (documentUrl && !isLoanDocumentForUser(documentUrl,borrowerId)) throw new ServiceError("INVALID_DOCUMENT","Dokumen pendukung tidak valid.");
  const {loan,notification} = await db.$transaction(async tx => {
    const ids = items.map(item=>item.itemId);
    // Acquire inventory locks in one deterministic order before reading reservations.
    await tx.$queryRaw`SELECT id FROM "Item" WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`;
    const rows = await tx.item.findMany({where:{id:{in:ids}},include:{category:true}});
    const inventory = new Map(rows.map(row=>[row.id,row]));
    const totals = new Map<string,number>();
    for (const {itemId, quantity} of items) {
      const row = inventory.get(itemId);
      if (!row || row.status !== "ACTIVE") throw new ServiceError("INACTIVE_ITEM","Barang tidak ditemukan atau tidak aktif.");
      const category = row.category;
      if (category.requiresDocument && !documentUrl) throw new ServiceError("DOCUMENT_REQUIRED",`Kategori ${category.name} memerlukan dokumen pendukung.`);
      if (+fields.dueAt - +fields.pickupAt > category.maxDurationDays * 86400000) throw new ServiceError("DURATION_LIMIT",`Durasi maksimal kategori ${category.name} adalah ${category.maxDurationDays} hari.`);
      const total = (totals.get(category.id) ?? 0) + quantity;
      if (total > category.maxQuantity) throw new ServiceError("QUANTITY_LIMIT",`Jumlah maksimal kategori ${category.name} adalah ${category.maxQuantity} unit.`);
      totals.set(category.id,total);
      if (quantity > await getAvailability(itemId,fields.pickupAt,fields.dueAt,tx)) throw new ServiceError("INSUFFICIENT_STOCK",`Stok ${row.name} tidak cukup untuk jadwal tersebut.`);
    }
    const pending = rows.some(row=>row.category.requiresApproval);
    const loan = await tx.loan.create({data:{...fields,borrowerId,documentUrl:documentUrl || null,items:{create:items},code:await nextCode(tx),status:pending?"PENDING":"APPROVED"}});
    const notification = await recordChange(tx,loan,pending?"LOAN_SUBMITTED":"LOAN_APPROVED",pending?"menunggu persetujuan":"disetujui secara otomatis");
    return {loan,notification};
  },{isolationLevel:"ReadCommitted"});
  await deliverCommitted(notification.id);
  return loan;
}

export async function cancelLoan(borrowerId:string,id:string) {
  const notification = await db.$transaction(async tx => {
    const [loan] = await tx.loan.updateManyAndReturn({
      where:{id,borrowerId,status:{in:["PENDING","APPROVED"]},pickupAt:{gt:new Date()}},
      data:{status:"CANCELLED",cancelReason:"Dibatalkan oleh peminjam."},
    });
    if (!loan) throw new ServiceError("CANNOT_CANCEL","Peminjaman tidak ditemukan atau tidak dapat dibatalkan.");
    return recordChange(tx,loan,"LOAN_CANCELLED","dibatalkan oleh peminjam");
  });
  await deliverCommitted(notification.id);
}

export function listBookableItems() {
  return db.item.findMany({where:{status:"ACTIVE"},orderBy:{name:"asc"},select:{id:true,name:true,category:{select:{requiresDocument:true,name:true,maxQuantity:true,maxDurationDays:true}}}});
}

export function listOwnLoans(borrowerId:string,status?:LoanStatus) {
  return db.loan.findMany({where:{borrowerId,status},orderBy:{createdAt:"desc"},select:{id:true,code:true,status:true,pickupAt:true,dueAt:true,eventName:true}});
}
export function getOwnLoan(borrowerId:string,id:string) {
  return db.loan.findFirst({where:{id,borrowerId},include:{items:{include:{item:{select:{name:true}}}}}});
}
