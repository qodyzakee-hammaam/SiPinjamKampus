import { notFound } from "next/navigation";
import Link from "next/link";
import { PrintReceipt } from "@/components/print-receipt";
import { requireRole } from "@/lib/auth/session";
import { formatJakartaDateTime } from "@/lib/date";
import { conditionNames } from "@/lib/handover";
import { handoverReceipt } from "@/server/services/handover-service";

export default async function Receipt({params}:{params:Promise<{id:string;handoverId:string}>}) {
  const actor = await requireRole();
  const {id,handoverId} = await params;
  const officer = actor.role==="OFFICER" || actor.role==="ADMIN";
  const h = await handoverReceipt(handoverId,id,officer?undefined:actor.id);
  if(!h) notFound();
  const rows = h.lines.length?h.lines:h.loan.items.map(row=>({itemId:row.itemId,itemName:row.item.name,quantity:row.quantity,condition:h.condition}));
  return <article className="handover-receipt grid max-w-2xl gap-4 rounded-xl border bg-white p-6">
    <Link href={officer?`/petugas/${id}`:`/peminjaman-saya/${id}`} className="underline print:hidden">Kembali ke peminjaman</Link>
    <div><p>SiPinjam Kampus · {h.loan.code}</p><h1 className="text-2xl font-bold">Bukti {h.type==="CHECKOUT"?"pengambilan":"pengembalian"}</h1></div>
    <div><p>Peminjam: {h.loan.borrower.name} {h.loan.borrower.identityNo}</p><p>Petugas: {h.officer.name}</p><p>Waktu: {formatJakartaDateTime(h.createdAt)} WIB</p></div>
    <table className="text-left"><caption className="sr-only">Kondisi barang</caption><thead><tr><th>Barang</th><th>Kondisi</th><th>Jumlah</th></tr></thead><tbody>{rows.map(row=><tr key={`${row.itemId}-${row.condition}`}><td>{row.itemName}</td><td>{conditionNames[row.condition]}</td><td>{row.quantity}</td></tr>)}</tbody></table>
    {h.notes && <p>Catatan: {h.notes}</p>}
    <ul>{h.photoUrls.filter(url=>url.startsWith("/api/uploads/")).map((url,i)=><li key={url}><a href={url} className="underline">Foto kondisi {i+1}</a></li>)}</ul>
    <PrintReceipt/>
  </article>;
}
