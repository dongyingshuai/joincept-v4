CREATE TABLE "DirectConversationSetting" (
  "ownerId" TEXT NOT NULL,
  "contactId" TEXT NOT NULL,
  "pinned" BOOLEAN NOT NULL DEFAULT false,
  "muted" BOOLEAN NOT NULL DEFAULT false,
  "blocked" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "DirectConversationSetting_pkey" PRIMARY KEY ("ownerId","contactId"),
  CONSTRAINT "DirectConversationSetting_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "DirectConversationSetting_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "DirectConversationSetting_contactId_idx" ON "DirectConversationSetting"("contactId");
ALTER TABLE "DirectMessage" ADD COLUMN "clearedForSender" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "clearedForRecipient" BOOLEAN NOT NULL DEFAULT false;
