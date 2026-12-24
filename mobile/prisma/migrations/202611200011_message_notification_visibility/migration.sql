BEGIN;

ALTER TABLE "Notification" ADD COLUMN "directMessageId" TEXT;
ALTER TABLE "DirectMessage" ADD COLUMN "requestKey" TEXT;

UPDATE "Notification" AS n
SET "directMessageId" = m."id"
FROM "DirectMessage" AS m
WHERE n."kind" = 'DIRECT_MESSAGE'
  AND n."eventId" = m."id"
  AND n."recipientId" = m."recipientId";

CREATE INDEX "Notification_directMessageId_idx" ON "Notification"("directMessageId");
CREATE UNIQUE INDEX "DirectMessage_senderId_requestKey_key" ON "DirectMessage"("senderId", "requestKey");

ALTER TABLE "Notification" ADD CONSTRAINT "Notification_directMessageId_fkey"
  FOREIGN KEY ("directMessageId") REFERENCES "DirectMessage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
