BEGIN;

-- CreateEnum
CREATE TYPE "DiscussionCategory" AS ENUM ('QUESTION', 'METHOD', 'REPRODUCTION', 'CHECKABLE', 'UNCONFIRMED');

-- CreateEnum
CREATE TYPE "DeliveryMode" AS ENUM ('IMMEDIATE', 'MUTE', 'SUMMARY');

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "paperId" TEXT,
ADD COLUMN     "summarized" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "PaperComment" (
    "id" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "parentId" TEXT,
    "requestKey" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "figure" TEXT,
    "category" "DiscussionCategory" NOT NULL,
    "state" "ContentState" NOT NULL DEFAULT 'VISIBLE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaperComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationPreference" (
    "paperId" TEXT NOT NULL,
    "identityId" TEXT NOT NULL,
    "mode" "DeliveryMode" NOT NULL DEFAULT 'IMMEDIATE',

    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("paperId","identityId")
);

-- CreateIndex
CREATE INDEX "PaperComment_paperId_state_createdAt_idx" ON "PaperComment"("paperId", "state", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PaperComment_id_paperId_key" ON "PaperComment"("id", "paperId");

-- CreateIndex
CREATE UNIQUE INDEX "PaperComment_authorId_requestKey_key" ON "PaperComment"("authorId", "requestKey");

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "Paper"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperComment" ADD CONSTRAINT "PaperComment_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "Paper"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperComment" ADD CONSTRAINT "PaperComment_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "Identity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperComment" ADD CONSTRAINT "PaperComment_parentId_paperId_fkey" FOREIGN KEY ("parentId", "paperId") REFERENCES "PaperComment"("id", "paperId") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "Paper"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_identityId_fkey" FOREIGN KEY ("identityId") REFERENCES "Identity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TRIGGER paper_comment_author_fixed BEFORE UPDATE OF "authorId" ON "PaperComment" FOR EACH ROW EXECUTE FUNCTION prevent_author_change();

COMMIT;
