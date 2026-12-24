-- Older reactions did not record a timestamp. Keep that distinction on upgrade.
ALTER TABLE "PostCommentLike" ADD COLUMN "createdAt" TIMESTAMP(3);
ALTER TABLE "PaperCommentLike" ADD COLUMN "createdAt" TIMESTAMP(3);
ALTER TABLE "PostCommentLike" ALTER COLUMN "createdAt" SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "PaperCommentLike" ALTER COLUMN "createdAt" SET DEFAULT CURRENT_TIMESTAMP;

CREATE VIEW "ReceivedContentLike" AS
SELECT p."authorId" AS "recipientId", r."actorId", r."createdAt", p.id AS "postId",
       NULL::text AS "paperId", NULL::text AS "commentId", NULL::text AS "parentId",
       p.title, NULL::text AS body
FROM "Reaction" r JOIN "Post" p ON p.id=r."postId" AND p.state='VISIBLE'
UNION ALL
SELECT c."authorId", r."actorId", r."createdAt", p.id, NULL, c.id, c."parentId", p.title, c.body
FROM "PostCommentLike" r JOIN "PostComment" c ON c.id=r."commentId" AND c.state='VISIBLE'
JOIN "Post" p ON p.id=c."postId" AND p.state='VISIBLE'
UNION ALL
SELECT c."authorId", r."actorId", r."createdAt", NULL, p.id, c.id, c."parentId", p.title, c.body
FROM "PaperCommentLike" r JOIN "PaperComment" c ON c.id=r."commentId" AND c.state='VISIBLE'
JOIN "Paper" p ON p.id=c."paperId";
