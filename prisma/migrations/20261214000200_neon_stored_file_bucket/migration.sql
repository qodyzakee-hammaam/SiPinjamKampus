-- Store uploaded media and private documents directly inside Neon PostgreSQL
-- instead of Vercel Blob or local ./uploads filesystem directories.
CREATE TABLE "StoredFile" (
    "key" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "ownerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoredFile_pkey" PRIMARY KEY ("key")
);

CREATE INDEX "StoredFile_scope_ownerId_idx" ON "StoredFile"("scope", "ownerId");

-- Default new categories to require approval and update existing categories.
ALTER TABLE "Category" ALTER COLUMN "requiresApproval" SET DEFAULT true;
UPDATE "Category" SET "requiresApproval" = true WHERE "requiresApproval" = false;
