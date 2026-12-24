export async function mentionPeople(pool, viewer, query) {
  const {rows} = await pool.query(`
    SELECT i.id,i.kind,i."publicNumber" AS number,COALESCE(a.name,c.nickname) AS name,m.id AS "avatarId"
    FROM "Identity" i
    LEFT JOIN "AcademicProfile" a ON a."identityId"=i.id
    LEFT JOIN "CommunityProfile" c ON c."identityId"=i.id
    LEFT JOIN "MediaAsset" m ON m."profileId"=i.id
    LEFT JOIN "Follow" f ON f."followingId"=i.id AND f."followerId"=$1
    WHERE i.id<>$1 AND COALESCE(a.name,c.nickname,'')<>''
      AND (strpos(lower(COALESCE(a.name,c.nickname)),lower($2))>0 OR strpos(lower(i."publicNumber"),lower($2))>0)
    ORDER BY (i."publicNumber"=upper($2)) DESC,(f.id IS NOT NULL) DESC,
      (lower(COALESCE(a.name,c.nickname))=lower($2)) DESC,i."createdAt" DESC,i.id LIMIT 16`, [viewer,query.trim().slice(0,100)]);
  return rows;
}

// Defer until the existing comment/reply notification has been written in this transaction.
export function installMentions(pool) {
  return pool.query(`
    CREATE TABLE IF NOT EXISTS "PreviewPostMention" (
      "postId" text NOT NULL REFERENCES "Post"(id) ON DELETE CASCADE,
      "recipientId" text NOT NULL REFERENCES "Identity"(id) ON DELETE CASCADE,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      PRIMARY KEY ("postId","recipientId")
    );
    CREATE INDEX IF NOT EXISTS preview_post_mentions_recipient ON "PreviewPostMention"("recipientId","createdAt" DESC);
    CREATE OR REPLACE FUNCTION preview_post_mentions() RETURNS trigger LANGUAGE plpgsql AS $fn$
    DECLARE recipients text[];
    BEGIN
      SELECT ARRAY(SELECT DISTINCT i.id FROM regexp_matches(NEW.body,'(?<![a-zA-Z0-9_])@(?:([^@\r\n]+?)（(J[0-9A-F]{13})）|(J[0-9A-F]{13})(?![a-zA-Z0-9_]))','gi') AS token(parts)
        JOIN "Identity" i ON i."publicNumber"=upper(COALESCE(parts[2],parts[3]))
        WHERE i.id<>NEW."authorId") INTO recipients;
      DELETE FROM "PreviewPostMention" WHERE "postId"=NEW.id AND NOT ("recipientId"=ANY(recipients));
      INSERT INTO "PreviewPostMention"("postId","recipientId")
        SELECT NEW.id,unnest(recipients) ON CONFLICT DO NOTHING;
      RETURN NULL;
    END $fn$;
    DROP TRIGGER IF EXISTS preview_mentions ON "Post";
    CREATE TRIGGER preview_mentions AFTER INSERT OR UPDATE OF body ON "Post"
      FOR EACH ROW EXECUTE FUNCTION preview_post_mentions();
    ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "mentioned" boolean NOT NULL DEFAULT false;
    CREATE OR REPLACE FUNCTION preview_comment_mentions() RETURNS trigger LANGUAGE plpgsql AS $fn$
    DECLARE
      paper text;
      post text;
      recipient record;
      event_kind "NotificationKind";
      destination text;
    BEGIN
      IF NEW.state <> 'VISIBLE' OR strpos(NEW.body,'@')=0 THEN RETURN NULL; END IF;
      IF TG_TABLE_NAME='PaperComment' THEN
        paper := NEW."paperId"; event_kind := 'PAPER_REPLY'; destination := '/papers/' || paper;
      ELSE
        post := NEW."postId"; event_kind := 'POST_REPLY'; destination := '/posts/' || post;
      END IF;
      FOR recipient IN
        SELECT DISTINCT i.id,i."notifyComments",pref.mode
        FROM regexp_matches(NEW.body,'(?<![a-zA-Z0-9_])@(?:([^@\r\n]+?)（(J[0-9A-F]{13})）|(J[0-9A-F]{13})(?![a-zA-Z0-9_]))','gi') AS token(parts)
        JOIN "Identity" i ON i."publicNumber"=upper(COALESCE(parts[2],parts[3]))
        LEFT JOIN "NotificationPreference" pref ON pref."paperId"=paper AND pref."identityId"=i.id
        WHERE i.id<>NEW."authorId"
      LOOP
        UPDATE "Notification" SET "mentioned"=true
          WHERE "recipientId"=recipient.id AND ("postCommentId"=NEW.id OR "paperCommentId"=NEW.id);
        IF NOT FOUND AND recipient.mode IS DISTINCT FROM 'MUTE' THEN
          INSERT INTO "Notification"(id,"eventId","recipientId",kind,"targetPath","postCommentId","paperId",
              "paperCommentId","deliveredAt","readAt",summarized,mentioned)
          VALUES(gen_random_uuid()::text,NEW.id,recipient.id,event_kind,destination || '?comment=' || NEW.id || '#comment-' || NEW.id,
              CASE WHEN post IS NOT NULL THEN NEW.id END,paper,CASE WHEN paper IS NOT NULL THEN NEW.id END,
              now(),CASE WHEN NOT recipient."notifyComments" THEN now() END,COALESCE(recipient.mode='SUMMARY',false),true)
          ON CONFLICT ("eventId","recipientId",kind) DO UPDATE SET mentioned=true;
        END IF;
      END LOOP;
      RETURN NULL;
    END $fn$;
    DROP TRIGGER IF EXISTS preview_mentions ON "PostComment";
    CREATE CONSTRAINT TRIGGER preview_mentions AFTER INSERT ON "PostComment" DEFERRABLE INITIALLY DEFERRED
      FOR EACH ROW EXECUTE FUNCTION preview_comment_mentions();
    DROP TRIGGER IF EXISTS preview_mentions ON "PaperComment";
    CREATE CONSTRAINT TRIGGER preview_mentions AFTER INSERT ON "PaperComment" DEFERRABLE INITIALLY DEFERRED
      FOR EACH ROW EXECUTE FUNCTION preview_comment_mentions();
  `);
}
