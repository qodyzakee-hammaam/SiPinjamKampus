"use server";
import { revalidatePath } from "next/cache";
import { requireApiRole } from "@/lib/auth/session";
import {
  cancelLoan,
  submitLoan,
  type Revision,
} from "@/server/services/booking-service";
import { decideLoan } from "@/server/services/approval-service";
import {
  toServiceErrorShape,
  type ActionResult,
} from "@/server/services/errors";

function refreshLoans() {
  revalidatePath("/dashboard");
  revalidatePath("/persetujuan");
  revalidatePath("/petugas", "layout");
  revalidatePath("/peminjaman-saya", "layout");
  revalidatePath("/katalog", "layout");
}

export async function submitLoanAction(
  input: unknown,
  revision?: Revision,
): Promise<ActionResult<string>> {
  try {
    const actor = await requireApiRole();
    const loan = await submitLoan(actor.id, input, revision);
    refreshLoans();
    return { ok: true, data: loan.id };
  } catch (error) {
    return { ok: false, error: toServiceErrorShape(error) };
  }
}
export async function decideLoanAction(input: unknown): Promise<ActionResult> {
  try {
    const actor = await requireApiRole("OFFICER", "ADMIN");
    await decideLoan(actor.id, input);
    refreshLoans();
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: toServiceErrorShape(error) };
  }
}
export async function cancelLoanAction(id: string): Promise<ActionResult> {
  try {
    const actor = await requireApiRole();
    await cancelLoan(actor.id, id);
    refreshLoans();
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: toServiceErrorShape(error) };
  }
}
