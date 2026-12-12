import { expect, it } from "vitest";
import { LoanStatus } from "@/generated/prisma/enums";
import { canTransition } from "@/server/services/loan-state";

const edges = [
  "DRAFT:PENDING",
  "PENDING:DRAFT",
  "PENDING:APPROVED",
  "PENDING:REJECTED",
  "PENDING:CANCELLED",
  "APPROVED:CANCELLED",
  "APPROVED:CHECKED_OUT",
  "CHECKED_OUT:RETURNED",
  "CHECKED_OUT:OVERDUE",
  "OVERDUE:RETURNED",
];
it.each(Object.values(LoanStatus))(
  "checks every transition from %s",
  (from) => {
    for (const to of Object.values(LoanStatus)) {
      expect(canTransition(from, to)).toBe(edges.includes(`${from}:${to}`));
    }
  },
);
