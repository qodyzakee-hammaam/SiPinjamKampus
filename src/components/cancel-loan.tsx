"use client";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { notifyRealtimeMutation } from "@/lib/realtime-client";
import { cancelLoanAction } from "@/server/actions/booking";
export function CancelLoan({ id }: { id: string }) {
  const router = useRouter();
  const [error, action, pending] = useActionState(async () => {
    const result = await cancelLoanAction(id);
    if (!result.ok) return result.error.message;
    notifyRealtimeMutation(["loans", "admin"]);
    router.refresh();
    return "";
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
