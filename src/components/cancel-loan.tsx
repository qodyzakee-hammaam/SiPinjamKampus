"use client";
import { useActionState } from "react";
import { cancelLoanAction } from "@/server/actions/booking";
export function CancelLoan({id}:{id:string}) {
  const [error,action,pending] = useActionState(async () => {
    const result = await cancelLoanAction(id);
    return result.ok?"":result.error.message;
  },"");
  return <form action={action}><button disabled={pending} className="rounded border border-red-800 px-3 py-2 text-red-800">{pending?"Membatalkan…":"Batalkan peminjaman"}</button>{error && <p role="alert">{error}</p>}</form>;
}
