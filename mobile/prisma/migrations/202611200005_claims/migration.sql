BEGIN;

-- CreateEnum
CREATE TYPE "ReviewState" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'REVOKED');

-- CreateEnum
CREATE TYPE "VerificationScope" AS ENUM ('ACADEMIC_IDENTITY', 'INSTITUTION');

-- CreateEnum
CREATE TYPE "StaffPermission" AS ENUM ('VERIFY', 'MODERATE', 'SECURITY');

-- CreateTable
CREATE TABLE "StaffGrant" (
    "accountId" TEXT NOT NULL,
    "permission" "StaffPermission" NOT NULL,

    CONSTRAINT "StaffGrant_pkey" PRIMARY KEY ("accountId","permission")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "operatorId" TEXT,
    "action" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaperClaim" (
    "id" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "paperAuthorId" TEXT NOT NULL,
    "identityId" TEXT NOT NULL,
    "applicantName" TEXT NOT NULL,
    "evidence" TEXT NOT NULL,
    "status" "ReviewState" NOT NULL DEFAULT 'PENDING',
    "reviewedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaperClaim_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IdentityVerification" (
    "id" TEXT NOT NULL,
    "identityId" TEXT NOT NULL,
    "scope" "VerificationScope" NOT NULL,
    "statement" TEXT NOT NULL,
    "evidence" TEXT NOT NULL,
    "status" "ReviewState" NOT NULL DEFAULT 'PENDING',
    "reviewedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IdentityVerification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AuditLog_targetId_createdAt_idx" ON "AuditLog"("targetId", "createdAt");

-- CreateIndex
CREATE INDEX "PaperClaim_paperId_status_idx" ON "PaperClaim"("paperId", "status");

-- CreateIndex
CREATE INDEX "PaperClaim_identityId_status_idx" ON "PaperClaim"("identityId", "status");

-- CreateIndex
CREATE INDEX "PaperClaim_status_createdAt_idx" ON "PaperClaim"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PaperClaim_paperId_identityId_key" ON "PaperClaim"("paperId", "identityId");

-- CreateIndex
CREATE INDEX "IdentityVerification_status_createdAt_idx" ON "IdentityVerification"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "IdentityVerification_identityId_scope_key" ON "IdentityVerification"("identityId", "scope");

-- AddForeignKey
ALTER TABLE "StaffGrant" ADD CONSTRAINT "StaffGrant_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperClaim" ADD CONSTRAINT "PaperClaim_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "Paper"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperClaim" ADD CONSTRAINT "PaperClaim_paperAuthorId_paperId_fkey" FOREIGN KEY ("paperAuthorId", "paperId") REFERENCES "PaperAuthor"("id", "paperId") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "PaperClaim" ADD CONSTRAINT "PaperClaim_identityId_fkey" FOREIGN KEY ("identityId") REFERENCES "Identity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IdentityVerification" ADD CONSTRAINT "IdentityVerification_identityId_fkey" FOREIGN KEY ("identityId") REFERENCES "Identity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX paper_claim_one_approved_per_author ON "PaperClaim" ("paperAuthorId") WHERE "status" = 'APPROVED';

COMMIT;
