import { parseWibMinute } from "@/lib/catalog-dates";
import { formatJakartaDateTime } from "@/lib/date";
import { db } from "@/lib/db";
import { loanLabels } from "@/lib/loan-labels";
import { effectiveStatus } from "./dashboard";
import { ServiceError } from "./errors";

const loanFields = {
  id: true,
  code: true,
  status: true,
  pickupAt: true,
  dueAt: true,
  borrower: { select: { name: true } },
} as const;

export function getItemHistory(id: string) {
  return db.item.findUnique({
    where: { id },
    select: {
      name: true,
      loanItems: {
        orderBy: [{ loan: { pickupAt: "desc" } }, { id: "asc" }],
        select: { id: true, quantity: true, loan: { select: loanFields } },
      },
    },
  });
}

function csvCell(value: string) {
  // Quoting protects separators; the apostrophe keeps spreadsheet formulas inert.
  const text = /^(?:[\t\r\n]|\s*[=+@-])/.test(value) ? `'${value}` : value;
  return `"${text.replaceAll('"', '""')}"`;
}

export async function exportLoanCsv(from: string, to: string) {
  const start = parseWibMinute(`${from}T00:00`);
  const end = parseWibMinute(`${to}T00:00`);
  if (!start || !end || start > end) {
    throw new ServiceError(
      "INVALID_DATE_RANGE",
      "Pilih rentang tanggal pengambilan yang valid.",
    );
  }
  const loans = await db.loan.findMany({
    where: { pickupAt: { gte: start, lt: new Date(+end + 86_400_000) } },
    orderBy: [{ pickupAt: "asc" }, { code: "asc" }],
    select: {
      ...loanFields,
      items: {
        orderBy: { id: "asc" },
        select: { quantity: true, item: { select: { name: true } } },
      },
    },
  });
  const now = new Date();
  const rows = [
    [
      "Kode",
      "Peminjam",
      "Barang",
      "Jumlah",
      "Pengambilan (WIB)",
      "Jatuh tempo (WIB)",
      "Status",
    ],
  ];
  for (const loan of loans) {
    for (const line of loan.items) {
      rows.push([
        loan.code,
        loan.borrower.name,
        line.item.name,
        String(line.quantity),
        formatJakartaDateTime(loan.pickupAt),
        formatJakartaDateTime(loan.dueAt),
        loanLabels[effectiveStatus(loan, now)],
      ]);
    }
  }
  return (
    "\uFEFF" +
    rows.map((row) => row.map(csvCell).join(",")).join("\r\n") +
    "\r\n"
  );
}
