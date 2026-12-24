import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { test } from "node:test";
import { grant, json, mutate, req, selectIdentity, setProfile, signup, withTestDatabase } from "./http.mjs";

test("one public paper thread notifies every qualified author once and permits continuing replies", async () => {
  const users = await Promise.all(Array.from({ length: 6 }, () => signup()));
  const [reader, authorA, authorB, muted, reviewer, pending] = users;
  const [r, a, b, m, staff, p] = await Promise.all([
    setProfile(reader.cookie, "COMMUNITY", "读者测试社区身份"),
    setProfile(authorA.cookie, "ACADEMIC", "Avery Lin"),
    setProfile(authorB.cookie, "ACADEMIC", "Morgan Chen"),
    setProfile(muted.cookie, "ACADEMIC", "Absent Contributor"),
    setProfile(reviewer.cookie, "COMMUNITY", "论文审查合成身份"),
    setProfile(pending.cookie, "ACADEMIC", "Pending Contributor"),
  ]);
  await grant(reviewer, "VERIFY");
  const { id } = await mutate("papers/import", reader.cookie, r, { doi: "10.55555/academic-test-discussion" });
  const { authors } = await json(`/api/v1/papers/${id}`);
  const pendingClaim = await mutate("papers/claim", pending.cookie, p, { id, paperAuthorId: authors[3].id, evidence: "需要审核的合成作者认领证据" });
  const approvedClaims = [];
  for (const [i, user] of [authorA, authorB, muted].entries()) {
    const claim = await mutate("papers/claim", user.cookie, [a, b, m][i], { id, paperAuthorId: authors[i].id, evidence: "用于可重复测试的合成论文认领证据" });
    await mutate("staff/claims/decide", reviewer.cookie, staff, { id: claim.id, status: "APPROVED", reason: "独立审核合成证据" });
    approvedClaims.push(claim.id);
  }
  await mutate("papers/preferences", muted.cookie, m, { id, mode: "MUTE" });
  await mutate("papers/preferences", authorB.cookie, b, { id, mode: "SUMMARY" });
  const question = { id, requestKey: randomUUID(), category: "QUESTION", body: "图 2 的归一化方法能否展开说明？", figure: "Fig. 2" };
  const [first, duplicate] = await Promise.all([
    mutate("papers/comment", reader.cookie, r, question),
    mutate("papers/comment", reader.cookie, r, question),
  ]);
  assert.deepEqual(first, duplicate);
  await mutate("papers/comment", reader.cookie, r, { ...question, body: "另一条正文" }, 409);
  const messages = await Promise.all([authorA, authorB, muted, pending].map((user) => json("/api/v1/inbox", { cookie: user.cookie })));
  assert.deepEqual(messages.map((box) => box.items.length), [1, 1, 0, 0]);
  assert.equal(messages[1].items[0].summarized, true);
  assert.equal(messages[1].items[0].paperTitle, "Research Reproducibility Fixture");
  assert.equal(messages[0].items[0].paperTitle, undefined);
  const locator = messages[0].items[0].targetPath;
  assert.match(locator, new RegExp(`comment-${first.id}$`));
  const discussionHtml = await (await req(locator, { cookie: authorA.cookie })).text();
  assert.ok(discussionHtml.includes(first.id) && discussionHtml.includes(question.body));
  await mutate("inbox/read", muted.cookie, m, { id: messages[0].items[0].id }, 404);
  await mutate("inbox/read", authorA.cookie, a, { id: messages[0].items[0].id });
  assert.equal((await json("/api/v1/inbox", { cookie: authorA.cookie })).unreadCount, 0);

  await mutate("papers/withdraw-comment", authorA.cookie, a, { id: first.id }, 403);
  const reply = await mutate("papers/comment", authorA.cookie, a, {
    id, requestKey: randomUUID(), parentId: first.id, category: "METHOD", body: "谢谢提问，这里按样本归一化。",
  });
  assert.equal((await json("/api/v1/inbox", { cookie: reader.cookie })).items[0].kind, "PAPER_REPLY");
  await mutate("papers/comment", reader.cookie, r, { id, requestKey: randomUUID(), parentId: reply.id, category: "REPRODUCTION", body: "我将按此方法检查复现。" });
  const thread = await json(`/api/v1/papers/${id}/discussion`);
  assert.equal(thread.length, 3);
  assert.equal(thread.find((item) => item.id === reply.id).badge, "已认证作者");
  assert.equal(thread.find((item) => item.id === first.id).badge, undefined);
  await selectIdentity(authorA.cookie, "COMMUNITY");
  assert.equal((await json("/api/v1/inbox", { cookie: authorA.cookie })).items.length, 0);

  const related = await mutate("papers/import", reader.cookie, r, { doi: "10.55555/academic-test-related" });
  const msg = { id: related.id, requestKey: randomUUID(), parentId: reply.id, category: "METHOD", body: "跨论文引用" };
  await mutate("papers/comment", reader.cookie, r, msg, 404);
  await selectIdentity(authorA.cookie, "ACADEMIC");
  const current = await json("/api/v1/identity", { cookie: authorA.cookie });
  await mutate("staff/claims/decide", reviewer.cookie, staff, { id: approvedClaims[1], status: "REVOKED", reason: "复核后撤销作者资格" });
  await mutate("staff/claims/decide", reviewer.cookie, staff, { id: pendingClaim.id, status: "REJECTED", reason: "合成核验材料不足" });
  const next = await mutate("papers/comment", reader.cookie, r, {
    id, requestKey: randomUUID(), category: "QUESTION", body: "第二条独立的论文提问。",
  });
  const after = await Promise.all([authorA, authorB, muted, pending].map((user) => json("/api/v1/inbox", { cookie: user.cookie })));
  assert.deepEqual(after.map((box) => box.items.some((item) => item.targetPath.endsWith("#comment-" + next.id))), [true, false, false, false]);
  await withTestDatabase(async (client) => {
    await client.query(
      `INSERT INTO "Notification" ("id","recipientId","eventId","kind","targetPath","paperId","paperCommentId")
       SELECT gen_random_uuid()::text, recipient, $1, 'PAPER_COMMENT', $2, $3, $1 FROM unnest($4::text[]) AS recipients(recipient)`,
      [next.id, `/papers/${id}?comment=${next.id}#comment-${next.id}`, id, [b.current.id, m.current.id]],
    );
  });
  await Promise.all([authorB, muted].map((user) => json("/api/v1/inbox", { cookie: user.cookie })));
  const queued = await withTestDatabase((client) => client.query(
    'SELECT "deliveredAt", "skippedAt" FROM "Notification" WHERE "eventId" = $1 AND "recipientId" = ANY($2::text[])', [next.id, [b.current.id, m.current.id]],
  ));
  assert.equal(queued.rows.length, 2);
  assert.ok(queued.rows.every((row) => row.deliveredAt === null && row.skippedAt !== null));
  await mutate("papers/comment", authorA.cookie, current, {
    id: related.id, requestKey: randomUUID(), category: "METHOD", body: "我没有认领这篇论文。",
  });
  assert.equal((await json(`/api/v1/papers/${related.id}/discussion`)).at(0).badge, undefined);
});

test("delivered paper notices follow withdrawal, moderation, restoration and deletion", async () => {
  const users = await Promise.all(Array.from({ length: 4 }, () => signup()));
  const [reader, author, moderator, appellate] = users;
  const [r, a, m, v] = await Promise.all([
    setProfile(reader.cookie, "COMMUNITY", "论文通知可见性读者"),
    setProfile(author.cookie, "ACADEMIC", "Avery Lin"),
    setProfile(moderator.cookie, "COMMUNITY", "初审合成身份"),
    setProfile(appellate.cookie, "COMMUNITY", "复核合成身份"),
  ]);
  await Promise.all([grant(moderator, "VERIFY"), grant(moderator, "MODERATE"), grant(appellate, "MODERATE")]);
  const { id } = await mutate("papers/import", reader.cookie, r, { doi: "10.55555/academic-test-recovery" });
  const { authors } = await json(`/api/v1/papers/${id}`);
  const claim = await mutate("papers/claim", author.cookie, a, { id, paperAuthorId: authors[0].id, evidence: "仅用于通知可见性的合成核验依据。" });
  const reason = "仅用于审核可见性的合成理由。";
  await mutate("staff/claims/decide", moderator.cookie, m, { id: claim.id, status: "APPROVED", reason });
  const comment = (who, actor, body, parentId) => mutate("papers/comment", who.cookie, actor, {
    id, requestKey: randomUUID(), category: "METHOD", body, parentId,
  });
  const inbox = (who) => json("/api/v1/inbox", { cookie: who.cookie });
  const related = (box, item) => box.items.filter(({ targetPath }) => targetPath.endsWith("#comment-" + item.id));
  const question = await comment(reader, r, "收到通知之后应能隐藏这条合成提问。");
  const reply = await comment(author, a, "这是供撤回测试使用的合成回复。", question.id);
  const [questionNotice] = related(await inbox(author), question);
  const [replyNotice] = related(await inbox(reader), reply);
  assert.ok(questionNotice && replyNotice);
  await mutate("papers/withdraw-comment", author.cookie, a, { id: reply.id });
  const withdrawn = await inbox(reader);
  assert.equal(related(withdrawn, reply).length, 0);
  assert.equal(withdrawn.unreadCount, 0);
  await mutate("inbox/read", reader.cookie, r, { id: replyNotice.id }, 404);
  const report = await mutate("reports/create", author.cookie, a, { type: "PAPER_COMMENT", id: question.id, reason });
  const decision = await mutate("staff/reports/decide", moderator.cookie, m, { id: report.id, outcome: "RESTRICT", reason });
  assert.equal(related(await inbox(author), question).length, 0);
  await mutate("inbox/read", author.cookie, a, { id: questionNotice.id }, 404);
  const appeal = await mutate("cases/appeal", reader.cookie, r, { id: decision.id, reason });
  await mutate("staff/appeals/decide", appellate.cookie, v, { id: appeal.id, status: "REVERSED", reason });
  assert.deepEqual(related(await inbox(author), question).map(({ id }) => id), [questionNotice.id]);
  await mutate("inbox/read", author.cookie, a, { id: questionNotice.id });
  const toDelete = await comment(reader, r, "仅在隔离数据库删除这条合成评论。");
  const [removedNotice] = related(await inbox(author), toDelete);
  assert.ok(removedNotice);
  await withTestDatabase((client) => client.query('DELETE FROM "PaperComment" WHERE "id" = $1', [toDelete.id]));
  assert.equal(related(await inbox(author), toDelete).length, 0);
  await mutate("inbox/read", author.cookie, a, { id: removedNotice.id }, 404);
});
