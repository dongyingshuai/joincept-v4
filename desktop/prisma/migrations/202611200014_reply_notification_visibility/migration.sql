BEGIN;

ALTER TABLE "Notification" ADD COLUMN "postCommentId" TEXT;
ALTER TABLE "Notification" ADD COLUMN "groupPostCommentId" TEXT;

UPDATE "Notification" AS n
SET "postCommentId" = c."id"
FROM "PostComment" AS c
WHERE n."kind" = 'POST_REPLY'
  AND n."eventId" = c."id"
  AND n."targetPath" IN (
    '/posts/' || c."postId" || '#comment-' || c."id",
    '/posts/' || c."postId" || '?comment=' || c."id" || '#comment-' || c."id"
  );

UPDATE "Notification" AS n
SET "groupPostCommentId" = c."id"
FROM "GroupPostComment" AS c JOIN "GroupPost" AS p ON p."id" = c."postId"
WHERE n."kind" = 'GROUP'
  AND n."eventId" = c."id"
  AND n."groupId" = p."groupId"
  AND n."targetPath" IN (
    '/groups/' || p."groupId" || '/posts/' || p."id" || '#comment-' || c."id",
    '/groups/' || p."groupId" || '/posts/' || p."id" || '?comment=' || c."id" || '#comment-' || c."id"
  );

CREATE INDEX "Notification_postCommentId_idx" ON "Notification"("postCommentId");
CREATE INDEX "Notification_groupPostCommentId_idx" ON "Notification"("groupPostCommentId");

ALTER TABLE "Notification" ADD CONSTRAINT "Notification_postCommentId_fkey"
  FOREIGN KEY ("postCommentId") REFERENCES "PostComment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_groupPostCommentId_fkey"
  FOREIGN KEY ("groupPostCommentId") REFERENCES "GroupPostComment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
