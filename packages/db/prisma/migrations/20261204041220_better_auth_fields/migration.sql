-- Better Auth compatibility + practice session question list.

-- Account: Better Auth field names (expiresAt renamed, data kept)
ALTER TABLE "Account" RENAME COLUMN "expiresAt" TO "accessTokenExpiresAt";
ALTER TABLE "Account" ADD COLUMN "refreshTokenExpiresAt" TIMESTAMP(3),
ADD COLUMN "scope" TEXT;

-- PracticeSession: questions served, in order
ALTER TABLE "PracticeSession" ADD COLUMN "questionIds" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Verification: Better Auth writes updatedAt
ALTER TABLE "Verification" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "Verification_identifier_idx" ON "Verification"("identifier");
