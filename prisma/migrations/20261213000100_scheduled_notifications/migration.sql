ALTER TABLE "Notification"
  ADD COLUMN "loanId" TEXT REFERENCES "Loan"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD COLUMN "scheduledEvent" TEXT,
  ADD COLUMN "retryAfter" TIMESTAMP(3);

CREATE UNIQUE INDEX "Notification_loanId_scheduledEvent_key" ON "Notification"("loanId", "scheduledEvent");
CREATE INDEX "Notification_sentAt_retryAfter_idx" ON "Notification"("sentAt", "retryAfter");
