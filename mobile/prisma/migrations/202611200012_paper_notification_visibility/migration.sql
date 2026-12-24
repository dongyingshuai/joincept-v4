BEGIN;

ALTER TABLE "Notification" ADD COLUMN "paperCommentId" TEXT;

UPDATE "Notification" AS n
SET "paperCommentId" = c."id"
FROM "PaperComment" AS c
WHERE n."kind" IN ('PAPER_COMMENT', 'PAPER_REPLY')
  AND n."eventId" = c."id"
  AND n."paperId" = c."paperId";

CREATE INDEX "Notification_paperCommentId_idx" ON "Notification"("paperCommentId");

ALTER TABLE "Notification" ADD CONSTRAINT "Notification_paperCommentId_fkey"
  FOREIGN KEY ("paperCommentId") REFERENCES "PaperComment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
