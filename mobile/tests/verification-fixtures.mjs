import { withTestDatabase } from "./http.mjs";

export function seedApprovedClaims(identityId, count) {
  return withTestDatabase((client) => client.query(
    `WITH papers AS (
       INSERT INTO "Paper" ("id", "source", "sourceId", "title")
       SELECT gen_random_uuid()::text, 'verification-fixture', gen_random_uuid()::text, '核验队列合成论文'
       FROM generate_series(1, $2::int) RETURNING "id"
     ), authors AS (
       INSERT INTO "PaperAuthor" ("id", "paperId", "position", "name")
       SELECT gen_random_uuid()::text, "id", 1, '核验分页合成署名' FROM papers RETURNING "id", "paperId"
     )
     INSERT INTO "PaperClaim" ("id", "paperId", "paperAuthorId", "identityId", "applicantName", "evidence", "status", "updatedAt")
     SELECT gen_random_uuid()::text, "paperId", "id", $1, '核验分页合成署名', '合成历史核验材料', 'APPROVED', now() FROM authors
     RETURNING "id", "paperId"`,
    [identityId, count],
  ));
}
