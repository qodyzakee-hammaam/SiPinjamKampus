import { LoanStatus } from "@/generated/prisma/enums";

const transitions: Record<LoanStatus, readonly LoanStatus[]> = {
  DRAFT: ["PENDING"],
  PENDING: ["APPROVED", "REJECTED", "DRAFT", "CANCELLED"],
  APPROVED: ["CHECKED_OUT", "CANCELLED"],
  CHECKED_OUT: ["OVERDUE", "RETURNED"],
  OVERDUE: ["RETURNED"],
  CANCELLED: [],
  RETURNED: [],
  REJECTED: [],
};

export function canTransition(from: LoanStatus, to: LoanStatus) {
  return transitions[from].includes(to);
}

export function allowedPreviousStatuses(to: LoanStatus) {
  return Object.values(LoanStatus).filter((from) => canTransition(from, to));
}
