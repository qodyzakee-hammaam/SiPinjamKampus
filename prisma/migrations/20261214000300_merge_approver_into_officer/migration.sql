-- Consolidate APPROVER role into OFFICER (Petugas).
UPDATE "User" SET "role" = 'OFFICER' WHERE "role" = 'APPROVER';

CREATE TYPE "Role_new" AS ENUM ('BORROWER', 'OFFICER', 'ADMIN');
ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User"
  ALTER COLUMN "role" TYPE "Role_new"
  USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "Role_old";
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'BORROWER';
