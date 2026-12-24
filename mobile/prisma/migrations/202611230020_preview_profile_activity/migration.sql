ALTER TABLE "Identity" ADD COLUMN "publicNumber" TEXT NOT NULL
  DEFAULT ('J'::text || upper(substr(replace((gen_random_uuid())::text, '-'::text, ''::text), 15, 13)));
CREATE UNIQUE INDEX "Identity_publicNumber_key" ON "Identity"("publicNumber");

CREATE TABLE "PaperLike" (
    "identityId" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PaperLike_pkey" PRIMARY KEY ("identityId", "paperId"),
    CONSTRAINT "PaperLike_identityId_fkey" FOREIGN KEY ("identityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PaperLike_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "Paper"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "PaperLike_identityId_createdAt_paperId_idx" ON "PaperLike"("identityId", "createdAt", "paperId");
CREATE INDEX "PaperLike_paperId_idx" ON "PaperLike"("paperId");

CREATE TYPE "ContentViewKind" AS ENUM ('POST', 'PAPER');
CREATE TABLE "ContentView" (
    "identityId" TEXT NOT NULL,
    "kind" "ContentViewKind" NOT NULL,
    "targetId" TEXT NOT NULL,
    "lastAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ContentView_pkey" PRIMARY KEY ("identityId", "kind", "targetId"),
    CONSTRAINT "ContentView_identityId_fkey" FOREIGN KEY ("identityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "ContentView_identityId_kind_lastAt_idx" ON "ContentView"("identityId", "kind", "lastAt");

INSERT INTO "ContentView" ("identityId", "kind", "targetId", "lastAt")
SELECT "identityId", (CASE WHEN kind::text LIKE 'POST_%' THEN 'POST' ELSE 'PAPER' END)::"ContentViewKind",
       "targetId", MAX("lastAt")
FROM "DiscoveryVisit"
WHERE "lastAt" >= CURRENT_TIMESTAMP - interval '60 days'
GROUP BY 1,2,3;

ALTER TABLE "Post" ADD COLUMN "paperLocation" TEXT NOT NULL DEFAULT '';
CREATE TABLE "PostAttachment" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "bytes" BYTEA NOT NULL,
    CONSTRAINT "PostAttachment_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PostAttachment_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "PostAttachment_postId_position_key" ON "PostAttachment"("postId", "position");
