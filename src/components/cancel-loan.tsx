"use client";
import { useActionState } from "react";
import { cancelLoanAction } from "@/server/actions/booking";
export function CancelLoan({ id }: { id: string }) {
  const [error, action, pending] = useActionState(async () => {
    const result = await cancelLoanAction(id);
    return result.ok ? "" : result.error.message;
  }, "");
  return (
    <form action={action}>
      <button disabled={pending} className="btn btn-danger">
        {pending ? "Membatalkan…" : "Batalkan peminjaman"}
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
