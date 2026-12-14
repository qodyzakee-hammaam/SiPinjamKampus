-- Every request must be approved by an approver or admin before pickup.
UPDATE "Category" SET "requiresApproval" = true;
