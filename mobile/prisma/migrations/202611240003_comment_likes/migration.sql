CREATE TABLE "PostCommentLike" (
  "actorId" TEXT NOT NULL REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "commentId" TEXT NOT NULL REFERENCES "PostComment"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  PRIMARY KEY ("actorId", "commentId")
);
CREATE INDEX "PostCommentLike_commentId_idx" ON "PostCommentLike"("commentId");
CREATE TABLE "PaperCommentLike" (
  "actorId" TEXT NOT NULL REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "commentId" TEXT NOT NULL REFERENCES "PaperComment"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  PRIMARY KEY ("actorId", "commentId")
);
CREATE INDEX "PaperCommentLike_commentId_idx" ON "PaperCommentLike"("commentId");
