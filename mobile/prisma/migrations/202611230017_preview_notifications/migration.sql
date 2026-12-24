ALTER TABLE "Identity" ADD COLUMN "notifyMessages" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "notifyComments" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "notifyLikes" BOOLEAN NOT NULL DEFAULT true;

ALTER TYPE "NotificationKind" ADD VALUE 'POST_LIKE';
ALTER TABLE "Notification" ADD COLUMN "likedPostId" TEXT;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_likedPostId_fkey"
  FOREIGN KEY ("likedPostId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;
