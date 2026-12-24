ALTER TABLE "MediaAsset"
  ADD COLUMN "postCommentId" TEXT UNIQUE REFERENCES "PostComment"("id") ON DELETE CASCADE,
  ADD COLUMN "paperCommentId" TEXT UNIQUE REFERENCES "PaperComment"("id") ON DELETE CASCADE,
  DROP CONSTRAINT media_has_one_owner,
  ADD CONSTRAINT media_has_one_owner CHECK (num_nonnulls("postId","profileId","postCommentId","paperCommentId") = 1);
