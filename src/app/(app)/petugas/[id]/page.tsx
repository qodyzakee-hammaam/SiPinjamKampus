import Link from "next/link";
import { notFound } from "next/navigation";
import { HandoverForm } from "@/components/handover-form";
import { LoanBadge } from "@/components/loan-status";
import { requireRole } from "@/lib/auth/session";
import { conditionNames } from "@/lib/handover";
import { handoverLoan } from "@/server/services/handover-service";

export default async function OfficerLoan({params}:{params:Promise<{id:string}>}) {
  await requireRole("OFFICER","ADMIN");
  const loan = await handoverLoan((await params).id);
  if(!loan) notFound();
  const items = loan.items.map(row=>({itemId:row.itemId,name:row.item.name,quantity:row.quantity}));
  const type = loan.status==="APPROVED"?"CHECKOUT":loan.status==="CHECKED_OUT"||loan.status==="OVERDUE"?"RETURN":null;
  return <div className="grid max-w-2xl gap-4"><Link href="/petugas" className="underline">Kembali ke Serah Terima</Link>
    <h1 className="text-3xl font-bold">{loan.code}</h1><p>{loan.borrower.name} {loan.borrower.identityNo} · <LoanBadge status={loan.status}/></p>
    {loan.handovers.map(h=><section className="grid gap-1 rounded-xl border bg-white p-4" key={h.id}>
      <h2 className="font-semibold">Kondisi {h.type==="CHECKOUT"?"saat pengambilan":"saat pengembalian"}</h2>
      {h.lines.length?<ul>{h.lines.map(line=><li key={`${line.itemId}-${line.condition}`}>{line.itemName} · {conditionNames[line.condition]} · {line.quantity} unit</li>)}</ul>:<p>{conditionNames[h.condition]}</p>}
      {h.notes && <p>{h.notes}</p>}<Link href={`/peminjaman-saya/${loan.id}/bukti/${h.id}`} className="underline">Lihat bukti {h.type==="CHECKOUT"?"pengambilan":"pengembalian"}</Link>
    </section>)}
    {type && <HandoverForm loanId={loan.id} type={type} items={items}/>}
  </div>;
}
