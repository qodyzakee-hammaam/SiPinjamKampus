import { requireRole } from "@/lib/auth/session";
import { formatJakartaDateTime } from "@/lib/date";
import { pendingLoans } from "@/server/services/approval-service";
import { ApprovalForm } from "@/components/approval-form";

export default async function ApprovalQueue() {
  await requireRole("APPROVER", "ADMIN");
  const loans = await pendingLoans();
  return (
    <div className="grid max-w-3xl gap-4">
      <h1 className="text-3xl font-bold">Persetujuan</h1>
      {!loans.length && <p>Tidak ada pengajuan yang menunggu persetujuan.</p>}
      {loans.map((loan) => (
        <article
          key={loan.id}
          className="grid gap-2 rounded-xl border bg-white p-5"
        >
          <h2 className="text-xl font-semibold">{loan.code}</h2>
          <p>
            {loan.borrower.name} {loan.borrower.identityNo} · {loan.eventName}
          </p>
          <p>
            {formatJakartaDateTime(loan.pickupAt)} –{" "}
            {formatJakartaDateTime(loan.dueAt)} WIB
          </p>
          <p>Tujuan: {loan.purpose}</p>
          <p>Kontak: {loan.contactPhone || "—"}</p>
          <ul>
            {loan.items.map((line) => (
              <li key={line.id}>
                {line.item.name} · {line.quantity} unit
              </li>
            ))}
          </ul>
          {loan.documentUrl?.startsWith("/api/uploads/documents/") && (
            <a className="underline" href={loan.documentUrl}>
              Buka dokumen pendukung
            </a>
          )}
          <ApprovalForm id={loan.id} version={loan.updatedAt.toISOString()} />
        </article>
      ))}
    </div>
  );
}
