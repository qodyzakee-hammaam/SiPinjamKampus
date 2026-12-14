"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { notifyRealtimeMutation } from "@/lib/realtime-client";
import { decideLoanAction } from "@/server/actions/booking";
import type { ApprovalDecision } from "@/generated/prisma/enums";

export function ApprovalForm({ id, version }: { id: string; version: string }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  function decide(decision: ApprovalDecision) {
    startTransition(async () => {
      setError("");
      const result = await decideLoanAction({ id, version, reason, decision });
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      notifyRealtimeMutation(["loans", "admin"]);
      router.refresh();
    });
  }
  return (
    <fieldset className="grid gap-2" disabled={pending}>
      <legend className="font-semibold">Keputusan</legend>
      <label>
        Alasan (wajib untuk penolakan)
        <textarea
          className="block w-full rounded border p-2"
          maxLength={2000}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={() => decide("APPROVED")}>
          Setujui
        </button>
        <button className="btn btn-outline" onClick={() => decide("REVISION")}>
          Minta revisi
        </button>
        <button className="btn btn-danger" onClick={() => decide("REJECTED")}>
          Tolak
        </button>
      </div>
      {pending && <p role="status">Menyimpan keputusan…</p>}
      {error && (
        <p role="alert" className="text-red-800">
          {error}
        </p>
      )}
    </fieldset>
  );
}
