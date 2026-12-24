import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { grant, json, mutate, req, selectIdentity, setProfile, signup, withTestDatabase } from "./http.mjs";
import { seedApprovedClaims } from "./verification-fixtures.mjs";

test("manually verified authors share one paper; verification evidence is private", async () => {
  const [authorA, authorB, reviewer, contender] = await Promise.all([signup(), signup(), signup(), signup()]);
  const [a, b, r, c] = await Promise.all([
    setProfile(authorA.cookie, "ACADEMIC", "Avery Lin"),
    setProfile(authorB.cookie, "ACADEMIC", "Morgan Chen"),
    setProfile(reviewer.cookie, "COMMUNITY", "测试核验人员"),
    setProfile(contender.cookie, "ACADEMIC", "测试重名作者"),
  ]);
  await grant(reviewer, "VERIFY");
  await mutate("profiles/edit", authorA.cookie, a, { name: "Avery Lin", institution: "合成研究机构", orcid: "0000-0001-2345-6789" });
  const { id } = await mutate("papers/import", authorA.cookie, a, { doi: "10.55555/academic-test" });
  const related = await mutate("papers/import", authorA.cookie, a, { doi: "10.55555/academic-test-related" });
  const paper = await json(`/api/v1/papers/${id}`);
  const other = await json(`/api/v1/papers/${related.id}`);
  const proof = "本测试的私有合成核验材料";
  await mutate("papers/claim", authorA.cookie, a, { id, paperAuthorId: other.authors[0].id, evidence: proof }, 404);
  const claimA = await mutate("papers/claim", authorA.cookie, a, { id, paperAuthorId: paper.authors[0].id, evidence: proof });
  const claimB = await mutate("papers/claim", authorB.cookie, b, { id, paperAuthorId: paper.authors[1].id, evidence: proof });
  const conflict = await mutate("papers/claim", contender.cookie, c, { id, paperAuthorId: paper.authors[0].id, evidence: proof });
  assert.equal((await json(`/api/v1/papers/${id}/claim`, { cookie: authorA.cookie })).status, "PENDING");
  assert.deepEqual(await json(`/api/v1/profiles/${a.current.id}/papers`), []);
  await req("/api/v1/staff/verification", { cookie: authorA.cookie, status: 403 });
  const reason = "审查通过的合成案例";
  await mutate("staff/claims/decide", authorA.cookie, a, { id: claimA.id, status: "APPROVED", reason }, 403);
  for (const claim of [claimA, claimB]) await mutate("staff/claims/decide", reviewer.cookie, r, { id: claim.id, status: "APPROVED", reason });
  await mutate("staff/claims/decide", reviewer.cookie, r, { id: conflict.id, status: "APPROVED", reason }, 409);
  await mutate("staff/claims/decide", reviewer.cookie, r, { id: conflict.id, status: "REJECTED", reason });
  const va = await mutate("profiles/verify", authorA.cookie, a, { scope: "INSTITUTION", evidence: proof });
  await mutate("staff/verifications/decide", reviewer.cookie, r, { id: va.id, status: "APPROVED", reason });
  const publicA = await json(`/api/v1/profiles/${a.current.id}`);
  assert.equal(publicA.verifiedInstitution, true);
  assert.equal(publicA.verifiedIdentity, false);
  for (const identity of [a, b]) {
    const matches = await json(`/api/v1/profiles/${identity.current.id}/papers`);
    assert.equal(matches[0].id, id);
    assert.ok(!JSON.stringify(matches).includes(proof));
  }
  await mutate("staff/claims/decide", reviewer.cookie, r, { id: claimA.id, status: "REVOKED", reason });
  assert.deepEqual(await json(`/api/v1/profiles/${a.current.id}/papers`), []);
  await mutate("profiles/edit", authorA.cookie, a, { name: "Avery Lin", institution: "不同机构" });
  assert.equal((await json(`/api/v1/profiles/${a.current.id}`)).verifiedInstitution, false);
  const community = await selectIdentity(authorA.cookie, "COMMUNITY");
  await mutate("papers/claim", authorA.cookie, community, { id, paperAuthorId: paper.authors[0].id, evidence: proof }, 403);
});

test("staff can page older verified records, revoke them and inspect terminal states", async () => {
  const [author, reviewer, fixtureOwner] = await Promise.all([signup(), signup(), signup()]);
  const [a, r] = await Promise.all([
    setProfile(author.cookie, "ACADEMIC", "Avery Lin"),
    setProfile(reviewer.cookie, "ACADEMIC", "核验回避测试"),
  ]);
  await grant(reviewer, "VERIFY");
  const proof = "此合成材料仅限专职核验人员查看";
  const reason = "独立复核合成历史材料";
  for (const [user, context] of [[author, a], [reviewer, r]]) {
    await mutate("profiles/edit", user.cookie, context, { name: context.current.name, institution: "合成机构" });
  }
  const { id } = await mutate("papers/import", author.cookie, a, { doi: "10.55555/academic-test-related" });
  const { authors } = await json(`/api/v1/papers/${id}`);
  const claim = await mutate("papers/claim", author.cookie, a, { id, paperAuthorId: authors[0].id, evidence: proof });
  const verification = await mutate("profiles/verify", author.cookie, a, { scope: "INSTITUTION", evidence: proof });
  const own = await mutate("profiles/verify", reviewer.cookie, r, { scope: "INSTITUTION", evidence: proof });
  const rejected = await mutate("profiles/verify", author.cookie, a, { scope: "ACADEMIC_IDENTITY", evidence: proof });
  await mutate("staff/claims/decide", reviewer.cookie, r, { id: claim.id, status: "APPROVED", reason });
  await mutate("staff/verifications/decide", reviewer.cookie, r, { id: verification.id, status: "APPROVED", reason });
  await mutate("staff/verifications/decide", reviewer.cookie, r, { id: rejected.id, status: "REJECTED", reason });
  const reply = await mutate("papers/comment", author.cookie, a, { id, requestKey: randomUUID(), category: "METHOD", body: "核验之前的公开学术讨论。" });
  const fixtureIdentity = await selectIdentity(fixtureOwner.cookie, "ACADEMIC");
  await seedApprovedClaims(fixtureIdentity.current.id, 101);
  await withTestDatabase(async (client) => {
    await client.query(`INSERT INTO "Account" ("id", "email", "name", "updatedAt")
      SELECT gen_random_uuid()::text, gen_random_uuid()::text || '@example.test', '核验队列合成账号', now()
      FROM generate_series(1, 101)`);
    await client.query(`INSERT INTO "IdentityVerification" ("id", "identityId", "scope", "statement", "evidence", "status", "updatedAt")
      SELECT gen_random_uuid()::text, i."id", 'INSTITUTION', '合成机构', '合成历史核验材料', 'APPROVED', now()
      FROM "Identity" i JOIN "Account" a ON a."id" = i."accountId"
      WHERE i."kind" = 'ACADEMIC' AND a."name" = '核验队列合成账号'`);
    await client.query('UPDATE "PaperClaim" SET "createdAt" = TIMESTAMP \'2020-01-01\', "updatedAt" = TIMESTAMP \'2020-01-01\' WHERE "id" = $1', [claim.id]);
    await client.query('UPDATE "IdentityVerification" SET "createdAt" = TIMESTAMP \'2020-01-01\', "updatedAt" = TIMESTAMP \'2020-01-01\' WHERE "id" = $1', [verification.id]);
  });
  const queue = "/api/v1/staff/verification";
  const options = { cookie: reviewer.cookie };
  const first = await json(`${queue}?status=APPROVED`, options);
  assert.ok(first.nextClaims && first.nextVerifications);
  assert.ok(!first.claims.some((record) => record.id === claim.id));
  assert.ok(!first.verifications.some((record) => record.id === verification.id));
  assert.ok(!JSON.stringify(first).includes("accountId"));
  for (const [list, next, filter, oldId] of [
    ["claims", "nextClaims", "claimsBefore", claim.id],
    ["verifications", "nextVerifications", "verificationsBefore", verification.id],
  ]) {
    const seen = new Set();
    let page = first;
    for (let index = 0; index < 10; index++) {
      for (const record of page[list]) {
        assert.ok(!seen.has(record.id));
        seen.add(record.id);
      }
      if (!page[next]) break;
      const params = new URLSearchParams({ status: "APPROVED", [filter]: page[next] });
      page = await json(`${queue}?${params}`, options);
    }
    assert.ok(seen.has(oldId));
  }
  assert.ok(!(await json(`${queue}?status=PENDING`, options)).verifications.some((row) => row.id === own.id));
  await req(`${queue}?status=APPROVED&claimsBefore=${encodeURIComponent(first.nextClaims)}`, { cookie: author.cookie, status: 403 });
  const publicPapers = `/api/v1/profiles/${a.current.id}/papers`;
  const publicProfile = `/api/v1/profiles/${a.current.id}`;
  const discussion = `/api/v1/papers/${id}/discussion`;
  assert.ok((await json(publicPapers)).some((paper) => paper.id === id));
  assert.equal((await json(publicProfile)).verifiedInstitution, true);
  assert.equal((await json(discussion)).find((item) => item.id === reply.id).badge, "已认证作者");
  await mutate("staff/claims/decide", reviewer.cookie, r, { id: claim.id, status: "REVOKED", reason });
  await mutate("staff/verifications/decide", reviewer.cookie, r, { id: verification.id, status: "REVOKED", reason });
  assert.ok(!(await json(publicPapers)).some((paper) => paper.id === id));
  assert.equal((await json(publicProfile)).verifiedInstitution, false);
  assert.equal((await json(discussion)).find((item) => item.id === reply.id).badge, undefined);
  const revoked = await json(`${queue}?status=REVOKED`, options);
  assert.ok(revoked.claims.some((row) => row.id === claim.id));
  assert.ok(revoked.verifications.some((row) => row.id === verification.id));
  assert.ok((await json(`${queue}?status=REJECTED`, options)).verifications.some((row) => row.id === rejected.id));
  const audit = await withTestDatabase((client) => client.query(
    `SELECT "action", "operatorId", "reason" FROM "AuditLog" WHERE "targetId" = ANY($1::text[]) AND "action" LIKE '%.REVOKED' ORDER BY "action"`,
    [[claim.id, verification.id]],
  ));
  assert.deepEqual(audit.rows, ["identity_verification.REVOKED", "paper_claim.REVOKED"].map((action) => ({ action, operatorId: reviewer.accountId, reason })));
});

test("revocation waiting for the paper leaves notification recipient keys available", async () => {
  const [author, reviewer] = await Promise.all([signup(), signup()]);
  const [a, r] = await Promise.all([
    setProfile(author.cookie, "ACADEMIC", "并发认领合成作者"), setProfile(reviewer.cookie, "COMMUNITY", "合成并发核验员"),
  ]);
  await grant(reviewer, "VERIFY");
  const [id, paperAuthorId] = [randomUUID(), randomUUID()];
  await withTestDatabase(async (client) => {
    await client.query(`INSERT INTO "Paper" ("id","source","sourceId","title") VALUES ($1,'lock-fixture',$1,'并发认领合成论文')`, [id]);
    await client.query(`INSERT INTO "PaperAuthor" ("id","paperId","position","name") VALUES ($1,$2,1,'并发认领合成作者')`, [paperAuthorId, id]);
  });
  const claim = await mutate("papers/claim", author.cookie, a, { id, paperAuthorId, evidence: "合成认领与通知并发场景。" });
  const reason = "独立复核合成并发认领。";
  await mutate("staff/claims/decide", reviewer.cookie, r, { id: claim.id, status: "APPROVED", reason });
  await withTestDatabase(async (client) => {
    await client.query("BEGIN");
    let revocation;
    try {
      // A comment holds this paper lock before its notice checks the recipient foreign key.
      await client.query('SELECT "id" FROM "Paper" WHERE "id" = $1 FOR UPDATE', [id]);
      revocation = mutate("staff/claims/decide", reviewer.cookie, r, { id: claim.id, status: "REVOKED", reason });
      revocation.catch(() => {});
      let awaitingPaper = false;
      for (let attempt = 0; attempt < 150; attempt++) {
        const { rows } = await client.query(`SELECT EXISTS (
          SELECT 1 FROM pg_locks WHERE NOT granted AND pg_backend_pid() = ANY(pg_blocking_pids(pid))
        ) AS waiting`);
        awaitingPaper = rows[0].waiting;
        if (awaitingPaper) break;
        await delay(20);
      }
      assert.ok(awaitingPaper, "The revocation must reach the paper lock while holding its identity lock");
      await client.query('SELECT "id" FROM "Identity" WHERE "id" = $1 FOR KEY SHARE NOWAIT', [a.current.id]);
    } finally {
      await client.query("ROLLBACK");
      await revocation;
    }
  });
  assert.equal((await json(`/api/v1/papers/${id}/claim`, { cookie: author.cookie })).status, "REVOKED");
});
