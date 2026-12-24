BEGIN;

UPDATE "Notification" AS n
SET "groupId" = g."id"
FROM "Group" AS g
WHERE n."kind" = 'GROUP'
  AND n."groupId" IS NULL
  AND n."targetPath" = '/groups/' || g."id";

COMMIT;
