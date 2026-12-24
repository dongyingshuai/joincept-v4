ALTER TABLE "Identity" ADD COLUMN "personalizedDiscovery" BOOLEAN NOT NULL DEFAULT true;

CREATE TYPE "DiscoveryVisitKind" AS ENUM ('POST_OPEN', 'POST_READ', 'PAPER_OPEN', 'PAPER_READ', 'PAPER_DISCUSSION');

CREATE TABLE "DiscoveryVisit" (
    "identityId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "kind" "DiscoveryVisitKind" NOT NULL,
    "lastAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "count" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "DiscoveryVisit_pkey" PRIMARY KEY ("identityId", "targetId", "kind"),
    CONSTRAINT "DiscoveryVisit_identityId_fkey" FOREIGN KEY ("identityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "DiscoveryVisit_identityId_lastAt_idx" ON "DiscoveryVisit"("identityId", "lastAt");

CREATE TABLE "PaperBookmark" (
    "identityId" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PaperBookmark_pkey" PRIMARY KEY ("identityId", "paperId"),
    CONSTRAINT "PaperBookmark_identityId_fkey" FOREIGN KEY ("identityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PaperBookmark_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "Paper"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "PaperBookmark_identityId_createdAt_paperId_idx" ON "PaperBookmark"("identityId", "createdAt", "paperId");
