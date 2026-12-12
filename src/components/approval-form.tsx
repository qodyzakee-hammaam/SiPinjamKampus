"use client";
import { useState, useTransition } from "react";
import { decideLoanAction } from "@/server/actions/booking";
import type { ApprovalDecision } from "@/generated/prisma/enums";

export function ApprovalForm({ id, version }: { id: string; version: string }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  function decide(decision: ApprovalDecision) {
    startTransition(async () => {
      setError("");
      const result = await decideLoanAction({ id, version, reason, decision });
      if (!result.ok) setError(result.error.message);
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
        <button
          className="rounded bg-emerald-800 px-3 py-2 text-white"
          onClick={() => decide("APPROVED")}
        >
          Setujui
        </button>
        <button
          className="rounded border px-3 py-2"
          onClick={() => decide("REVISION")}
        >
          Minta revisi
        </button>
        <button
          className="rounded border px-3 py-2 text-red-800"
          onClick={() => decide("REJECTED")}
        >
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
