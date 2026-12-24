import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { test } from "node:test";
import { grant, json, mutate, req, selectIdentity, setProfile, signup, withTestDatabase } from "./http.mjs";

test("public search and independent reporting, moderation and appeal share visibility rules", async () => {
  const [owner, reader, moderator, appellate] = await Promise.all([signup(), signup(), signup(), signup()]);
  const [o, r, m, a] = await Promise.all([
    setProfile(owner.cookie, "ACADEMIC", "陈复现学者"),
    setProfile(reader.cookie, "COMMUNITY", "评议测试读者"),
    setProfile(moderator.cookie, "COMMUNITY", "合成初审员"),
    setProfile(appellate.cookie, "COMMUNITY", "合成复核员"),
  ]);
  await Promise.all([grant(moderator, "MODERATE"), grant(appellate, "MODERATE")]);
  const { id } = await mutate("posts/save", owner.cookie, o, {
    title: "模型复现：公开科研问答", topic: "模型复现", kind: "QUESTION",
    body: "这是可公开讨论的合成提问。",
  });
  const privateGroup = await mutate("groups/create", owner.cookie, o, {
    name: "模型复现内部详情", topic: "模型复现", description: "隐私群组不可检索。", visibility: "PRIVATE",
  });
  const publicGroup = await mutate("groups/create", owner.cookie, o, {
    name: "模型复现公开小组", topic: "模型复现", description: "公开群可检索。", visibility: "PUBLIC",
  });
  const paper = await mutate("papers/import", owner.cookie, o, { doi: "10.55555/academic-test" });
  const privatePost = await mutate("groups/posts", owner.cookie, o, { id: privateGroup.id, title: "模型复现的私密讨论", body: "仅可向专项审核人员披露。" });
  const openPost = await mutate("groups/posts", owner.cookie, o, { id: publicGroup.id, title: "公开群讨论", body: "供非成员阅读。" });
  const openComment = await mutate("groups/comments", owner.cookie, o, { id: openPost.id, body: "公开群里可举报的测试评论。" });
  const openThread = await req(`/groups/${publicGroup.id}/posts/${openPost.id}`, { cookie: reader.cookie });
  const openHtml = await openThread.text();
  assert.ok(openHtml.includes('name="type" value="GROUP_COMMENT"'));
  assert.ok(openHtml.includes("加入群组后可参与讨论"));
  assert.ok(!openHtml.includes('action="/api/v1/groups/comments"'));
  await mutate("reports/create", reader.cookie, r, { type: "GROUP_COMMENT", id: openComment.id, reason: "公开群非成员可以举报。" });
  const search = () => json("/api/v1/search?q=" + encodeURIComponent("模型復現"));
  const results = await search();
  assert.ok(results.posts.some((item) => item.id === id));
  assert.ok(results.questions.some((item) => item.id === id));
  assert.ok(results.topics.some((item) => item.name === "模型复现"));
  assert.ok(results.groups.some((group) => group.id === publicGroup.id));
  assert.ok(!JSON.stringify(results).includes(privateGroup.id));
  assert.ok((await json("/api/v1/search?q=Avery&type=papers")).papers.some((item) => item.id === paper.id));
  assert.ok(!JSON.stringify(await search()).includes(privatePost.id));
  assert.ok((await json("/api/v1/search?q=" + encodeURIComponent("復現學者") + "&type=academics")).academics.some((item) => item.id === o.current.id));
  const groupSuggestions = `/api/v1/search/suggestions?q=${encodeURIComponent("模型復現")}&type=groups`;
  const allowedSuggestion = { href: `/groups/${publicGroup.id}`, label: "模型复现公开小组", type: "groups" };
  assert.deepEqual(await json(groupSuggestions), [allowedSuggestion]);
  assert.deepEqual(await json(groupSuggestions, { cookie: owner.cookie }), [allowedSuggestion]);
  assert.deepEqual(await json("/api/v1/search/suggestions?q=10.55555%2Facademic-test&type=papers"), [
    { href: `/papers/${paper.id}`, label: "Research Reproducibility Fixture", type: "papers" },
  ]);
  assert.deepEqual(await json("/api/v1/search/suggestions?q=陳"), []);

  const reason = "用合成帖验证独立审核和申诉";
  const paperComment = await mutate("papers/comment", owner.cookie, o, {
    id: paper.id, requestKey: randomUUID(), body: "合成的正常方法讨论。", category: "METHOD",
  });
  const paperReport = await mutate("reports/create", reader.cookie, r, { type: "PAPER_COMMENT", id: paperComment.id, reason });
  await mutate("reports/create", reader.cookie, r, { type: "GROUP_POST", id: privatePost.id, reason }, 404);
  const privateReport = await mutate("reports/create", owner.cookie, o, { type: "GROUP_POST", id: privatePost.id, reason });
  const report = await mutate("reports/create", reader.cookie, r, { type: "POST", id, reason });
  await req("/api/v1/staff/moderation", { cookie: reader.cookie, status: 403 });
  let queue = await json("/api/v1/staff/moderation", { cookie: moderator.cookie });
  assert.ok(queue.reports.some((item) => item.id === report.id));
  assert.ok(!queue.reports.some((item) => item.id === privateReport.id));
  await mutate("staff/reports/decide", moderator.cookie, m, { id: privateReport.id, outcome: "DISMISS", reason }, 404);
  await grant(appellate, "PRIVATE_REVIEW");
  queue = await json("/api/v1/staff/moderation", { cookie: appellate.cookie });
  assert.ok(queue.reports.some((item) => item.id === privateReport.id));
  await mutate("staff/reports/decide", moderator.cookie, m, { id: paperReport.id, outcome: "DISMISS", reason: "正常学术批评和方法讨论，保留公开内容" });
  assert.ok((await json(`/api/v1/papers/${paper.id}/discussion`)).some((item) => item.id === paperComment.id));
  const privatePath = `/api/v1/groups/${privateGroup.id}/posts/${privatePost.id}`;
  const groupAction = await mutate("staff/reports/decide", appellate.cookie, a, { id: privateReport.id, outcome: "RESTRICT", reason });
  await req(privatePath, { cookie: owner.cookie, status: 404 });
  const groupAppeal = await mutate("cases/appeal", owner.cookie, o, { id: groupAction.id, reason });
  await mutate("staff/appeals/decide", moderator.cookie, m, { id: groupAppeal.id, status: "REVERSED", reason }, 404);
  await grant(moderator, "PRIVATE_REVIEW");
  await mutate("staff/appeals/decide", moderator.cookie, m, { id: groupAppeal.id, status: "REVERSED", reason });
  await req(privatePath, { cookie: owner.cookie });
  await req(privatePath, { cookie: reader.cookie, status: 404 });

  const action = await mutate("staff/reports/decide", moderator.cookie, m, { id: report.id, outcome: "RESTRICT", reason });
  await req(`/api/v1/posts/${id}`, { status: 404 });
  assert.ok(!(await search()).posts.some((post) => post.id === id));
  await mutate("cases/appeal", reader.cookie, r, { id: action.id, reason }, 404);
  const cases = await json("/api/v1/cases", { cookie: owner.cookie });
  assert.ok(cases.restrictions.some((entry) => entry.id === action.id));
  const appeal = await mutate("cases/appeal", owner.cookie, o, { id: action.id, reason });
  await mutate("staff/appeals/decide", moderator.cookie, m, { id: appeal.id, status: "REVERSED", reason }, 403);
  await mutate("staff/appeals/decide", appellate.cookie, a, { id: appeal.id, status: "REVERSED", reason });
  await req(`/api/v1/posts/${id}`);
  assert.ok((await search()).posts.some((post) => post.id === id));
  assert.equal((await json("/api/v1/cases", { cookie: owner.cookie })).restrictions.find((entry) => entry.id === action.id).appeal.status, "REVERSED");
});

test("identity map lookup requires a separate role and records an audit entry", async () => {
  const [subject, operator] = await Promise.all([signup(), signup()]);
  const [subjectCtx, op] = await Promise.all([
    setProfile(subject.cookie, "COMMUNITY", "合成主体"),
    setProfile(operator.cookie, "COMMUNITY", "合成安全员"),
  ]);
  const body = { id: subjectCtx.current.id, ticket: "TEST-CASE-SECURITY" };
  await grant(operator, "MODERATE");
  await mutate("staff/identity-lookup", operator.cookie, op, body, 403);
  await grant(operator, "SECURITY");
  const result = await mutate("staff/identity-lookup", operator.cookie, op, body);
  assert.equal(result.match.accountId, subject.accountId);
  assert.equal(result.match.identities.length, 2);
  const { default: pg } = await import("pg");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const audit = await client.query('SELECT "action", "targetId", "reason" FROM "AuditLog" WHERE "operatorId" = $1 AND "action" = $2', [operator.accountId, "identity.lookup"]);
    assert.deepEqual(audit.rows, [{ action: "identity.lookup", targetId: body.id, reason: body.ticket }]);
  } finally {
    await client.end();
  }
});

test("old moderation cases remain addressable only by the participating identity", async () => {
  const [owner, reader, initial, appellate] = await Promise.all([signup(), signup(), signup(), signup()]);
  const [o, r, m, a] = await Promise.all([owner, reader, initial, appellate].map(({ cookie }, index) =>
    setProfile(cookie, "COMMUNITY", "案件分页合成身份 " + index)));
  await Promise.all([grant(initial, "MODERATE"), grant(appellate, "MODERATE")]);
  const { id } = await mutate("posts/save", owner.cookie, o, {
    title: "旧处置直达测试", topic: "案件验收", kind: "NOTE", body: "仅用于实库回归的合成内容。",
  });
  const report = await mutate("reports/create", reader.cookie, r, { type: "POST", id, reason: "旧案例独立处理验证。" });
  const action = await mutate("staff/reports/decide", initial.cookie, m, { id: report.id, outcome: "RESTRICT", reason: "合成旧案例处置说明。" });
  await withTestDatabase((client) => client.query(
    `WITH reports AS (
       INSERT INTO "Report" ("id", "reporterId", "targetOwnerId", "targetType", "targetId", "reason", "sensitive", "createdAt")
       SELECT gen_random_uuid()::text, $1, $2, 'POST', gen_random_uuid()::text, '较新的合成举报', false, now() + interval '1 minute'
       FROM generate_series(1, 41) RETURNING "id"
     )
     INSERT INTO "ModerationAction" ("id", "reportId", "moderatorId", "outcome", "reason", "createdAt")
     SELECT gen_random_uuid()::text, "id", $3, 'RESTRICT', '较新的合成处置', now() + interval '1 minute' FROM reports`,
    [r.current.id, o.current.id, initial.accountId],
  ));
  const endpoint = "/api/v1/cases";
  const reporter = { cookie: reader.cookie };
  const affected = { cookie: owner.cookie };
  const [reported, restricted] = await Promise.all([json(endpoint, reporter), json(endpoint, affected)]);
  assert.equal(reported.reports.length, 40);
  assert.equal(restricted.restrictions.length, 40);
  assert.ok(reported.nextReports && restricted.nextRestrictions);
  const olderReports = await json(`${endpoint}?reportsBefore=${encodeURIComponent(reported.nextReports)}`, reporter);
  const olderRestrictions = await json(`${endpoint}?restrictionsBefore=${encodeURIComponent(restricted.nextRestrictions)}`, affected);
  assert.ok(olderReports.reports.some((row) => row.id === report.id));
  assert.ok(olderRestrictions.restrictions.some((row) => row.id === action.id));
  assert.ok(!olderReports.reports.some((row) => reported.reports.some((first) => first.id === row.id)));
  assert.ok(!olderRestrictions.restrictions.some((row) => restricted.restrictions.some((first) => first.id === row.id)));
  const reportQuery = `?report=${report.id}`;
  const restrictionQuery = `?restriction=${action.id}`;
  assert.deepEqual((await json(endpoint + reportQuery, reporter)).reports.map((row) => row.id), [report.id]);
  assert.deepEqual((await json(endpoint + restrictionQuery, affected)).restrictions.map((row) => row.id), [action.id]);
  await req(endpoint + restrictionQuery, { ...reporter, status: 404 });
  await req(endpoint + reportQuery, { ...affected, status: 404 });
  await req(endpoint + restrictionQuery, { status: 401 });
  await selectIdentity(owner.cookie, "ACADEMIC");
  await req(endpoint + restrictionQuery, { ...affected, status: 404 });
  assert.equal((await json("/api/v1/inbox", affected)).items.filter(({ kind }) => kind === "MODERATION").length, 0);
  const active = await selectIdentity(owner.cookie, "COMMUNITY");
  const reporterPath = `/cases${reportQuery}#report-${report.id}`;
  const ownerPath = `/cases${restrictionQuery}#restriction-${action.id}`;
  assert.ok((await json("/api/v1/inbox", reporter)).items.some((notice) => notice.targetPath === reporterPath));
  assert.ok((await json("/api/v1/inbox", affected)).items.some((notice) => notice.targetPath === ownerPath));
  const appeal = await mutate("cases/appeal", owner.cookie, active, { id: action.id, reason: "请求独立复核旧案例。" });
  await mutate("staff/appeals/decide", appellate.cookie, a, { id: appeal.id, status: "REVERSED", reason: "独立复核后撤销旧决定。" });
  assert.equal((await json(endpoint + restrictionQuery, affected)).restrictions[0].appeal.status, "REVERSED");
  assert.equal((await json("/api/v1/inbox", affected)).items.filter((notice) => notice.targetPath === ownerPath).length, 2);
});

test("private message moderation restricts content and its notification to the correct identities", async () => {
  const [sender, receiver, reviewer, appellate] = await Promise.all([signup(), signup(), signup(), signup()]);
  const [author, recipient, moderator, secondReviewer] = await Promise.all([
    setProfile(sender.cookie, "COMMUNITY", "私信专项作者"), setProfile(receiver.cookie, "COMMUNITY", "私信专项收件人"),
    setProfile(reviewer.cookie, "COMMUNITY", "专项初审员"), setProfile(appellate.cookie, "COMMUNITY", "专项复核员"),
  ]);
  await Promise.all([grant(reviewer, "MODERATE"), grant(appellate, "MODERATE")]);
  const text = "合成私信正文，仅限本次权限验收。";
  const { id } = await mutate("messages/send", sender.cookie, author, { id: recipient.current.id, body: text });
  const inbox = async () => json("/api/v1/inbox", { cookie: receiver.cookie });
  const toAuthor = `/api/v1/messages/${author.current.id}`;
  const fromAuthor = `/api/v1/messages/${recipient.current.id}`;
  const receivedMessage = (await inbox()).items.find((item) => item.kind === "DIRECT_MESSAGE");
  assert.ok(receivedMessage);
  const reason = "需要专项审核的合成私信。";
  const report = { id, type: "DIRECT_MESSAGE", reason };
  const alternate = await selectIdentity(receiver.cookie, "ACADEMIC");
  await mutate("reports/create", receiver.cookie, alternate, report, 404);
  assert.deepEqual((await json(toAuthor, { cookie: receiver.cookie })).messages, []);
  const active = await selectIdentity(receiver.cookie, "COMMUNITY");
  assert.equal((await json(toAuthor, { cookie: receiver.cookie })).messages[0].body, text);
  const page = await req(`/messages/${author.current.id}`, { cookie: receiver.cookie });
  assert.match(await page.text(), /name="type" value="DIRECT_MESSAGE"/);
  await mutate("reports/create", sender.cookie, author, report, 404);
  const [filed, retry] = await Promise.all([0, 1].map(() => mutate("reports/create", receiver.cookie, active, report)));
  assert.equal(filed.id, retry.id);
  const review = { id: filed.id, outcome: "RESTRICT", reason };
  const queue = () => json("/api/v1/staff/moderation", { cookie: reviewer.cookie });
  assert.ok(!(await queue()).reports.some((item) => item.id === filed.id));
  await mutate("staff/reports/decide", reviewer.cookie, moderator, review, 404);
  await grant(reviewer, "PRIVATE_REVIEW");
  const exposed = (await queue()).reports.find((item) => item.id === filed.id);
  assert.equal(exposed.targetText, text);
  assert.deepEqual(Object.keys(exposed).sort(), ["id", "reason", "sensitive", "targetText", "targetType"].sort());
  const reviews = await Promise.allSettled([0, 1].map(() => mutate("staff/reports/decide", reviewer.cookie, moderator, review)));
  const action = reviews.find((result) => result.status === "fulfilled")?.value;
  assert.ok(action);
  assert.equal(reviews.filter((result) => result.status === "fulfilled").length, 1);
  const failed = reviews.find((result) => result.status === "rejected");
  assert.match(failed.reason.message, /409/);
  assert.deepEqual((await json(toAuthor, { cookie: receiver.cookie })).messages, []);
  assert.deepEqual((await json(fromAuthor, { cookie: sender.cookie })).messages, []);
  assert.ok(!(await inbox()).items.some((item) => item.id === receivedMessage.id));
  await mutate("inbox/read", receiver.cookie, active, { id: receivedMessage.id }, 404);

  const appeal = await mutate("cases/appeal", sender.cookie, author, { id: action.id, reason });
  const decision = { id: appeal.id, status: "REVERSED", reason };
  await mutate("staff/appeals/decide", appellate.cookie, secondReviewer, decision, 404);
  await grant(appellate, "PRIVATE_REVIEW");
  await mutate("staff/appeals/decide", appellate.cookie, secondReviewer, decision);
  assert.equal((await json(toAuthor, { cookie: receiver.cookie })).messages[0].id, id);
  assert.equal((await inbox()).items.filter((item) => item.id === receivedMessage.id).length, 1);
  await mutate("inbox/read", receiver.cookie, active, { id: receivedMessage.id });
  assert.ok((await inbox()).items.find((item) => item.id === receivedMessage.id).readAt);
  await withTestDatabase(async (client) => {
    const { rows } = await client.query(`SELECT "action" FROM "AuditLog" WHERE "targetId" IN ($1,$2) ORDER BY "action"`, [filed.id, appeal.id]);
    assert.deepEqual(rows.map(({ action }) => action), ["appeal.REVERSED", "moderation.RESTRICT"]);
  });
});

test("private message retries, sender withdrawal and data deletion never leave a live notification", async () => {
  const [sender, receiver] = await Promise.all([signup(), signup()]);
  const [author, recipient] = await Promise.all([
    setProfile(sender.cookie, "COMMUNITY", "私信撤回发送人"), setProfile(receiver.cookie, "COMMUNITY", "私信撤回接收人"),
  ]);
  const payload = { id: recipient.current.id, body: "合成私信，用来检查重复与撤回。", requestKey: randomUUID() };
  const submit = () => mutate("messages/send", sender.cookie, author, payload);
  const [first, retry] = await Promise.all([submit(), submit()]);
  assert.equal(first.id, retry.id);
  await mutate("messages/send", sender.cookie, author, { ...payload, body: "冲突的重试内容" }, 409);
  const inbox = async () => (await json("/api/v1/inbox", { cookie: receiver.cookie })).items;
  const thread = async () => (await json(`/api/v1/messages/${author.current.id}`, { cookie: receiver.cookie })).messages;
  assert.equal((await inbox()).filter(({ kind }) => kind === "DIRECT_MESSAGE").length, 1);
  assert.deepEqual((await thread()).map(({ id }) => id), [first.id]);
  await mutate("messages/withdraw", receiver.cookie, recipient, { id: first.id }, 404);
  const alternate = await selectIdentity(sender.cookie, "ACADEMIC");
  await mutate("messages/withdraw", sender.cookie, alternate, { id: first.id }, 404);
  const originating = await selectIdentity(sender.cookie, "COMMUNITY");
  const withdraw = () => mutate("messages/withdraw", sender.cookie, originating, { id: first.id });
  await Promise.all([withdraw(), withdraw()]);
  await mutate("messages/send", sender.cookie, originating, payload);
  assert.deepEqual(await inbox(), []);
  assert.deepEqual(await thread(), []);

  const another = await mutate("messages/send", sender.cookie, originating, { ...payload, requestKey: randomUUID() });
  assert.equal((await inbox()).length, 1);
  await withTestDatabase((client) => client.query(`DELETE FROM "DirectMessage" WHERE "id" = $1`, [another.id]));
  assert.deepEqual(await inbox(), []);
  assert.deepEqual(await thread(), []);
});

test("a removed target leaves a reviewable record without blocking the rest of the queue", async () => {
  const users = await Promise.all(Array.from({ length: 5 }, () => signup()));
  const [sender, receiver, initial, appellate, ordinary] = users;
  const [from, to, staff, review] = await Promise.all(users.slice(0, 4).map(({ cookie }, index) =>
    setProfile(cookie, "COMMUNITY", "缺失目标合成测试 " + index)));
  await Promise.all([
    grant(initial, "MODERATE"), grant(initial, "PRIVATE_REVIEW"), grant(appellate, "MODERATE"),
    grant(appellate, "PRIVATE_REVIEW"), grant(ordinary, "MODERATE"),
  ]);
  const reason = "隔离数据库中的合成案例";
  const openReport = async (body) => {
    const { id } = await mutate("messages/send", sender.cookie, from, { id: to.current.id, body });
    const report = await mutate("reports/create", receiver.cookie, to, { type: "DIRECT_MESSAGE", id, reason });
    return { id, reportId: report.id };
  };
  const absent = await openReport("已经删除的原始举报私信。");
  const live = await openReport("应继续处理的另一条私信。");
  const removedAfterDecision = await openReport("已处置后删除的原始私信。");
  const action = await mutate("staff/reports/decide", initial.cookie, staff, { id: removedAfterDecision.reportId, outcome: "RESTRICT", reason });
  const appeal = await mutate("cases/appeal", sender.cookie, from, { id: action.id, reason });
  await withTestDatabase((client) => client.query('DELETE FROM "DirectMessage" WHERE "id" = ANY($1::text[])', [[absent.id, removedAfterDecision.id]]));
  const path = "/api/v1/staff/moderation";
  const publicQueue = await json(path, { cookie: ordinary.cookie });
  assert.ok(!publicQueue.reports.some((item) => [absent.reportId, live.reportId].includes(item.id)));
  assert.ok(!publicQueue.appeals.some((item) => item.id === appeal.id));
  const queue = await json(path, { cookie: appellate.cookie });
  assert.equal(queue.reports.find((item) => item.id === absent.reportId).targetText, null);
  assert.equal(queue.reports.find((item) => item.id === live.reportId).targetText, "应继续处理的另一条私信。");
  assert.equal(queue.appeals.find((item) => item.id === appeal.id).targetText, null);
  const initialQueue = await json(path, { cookie: initial.cookie });
  assert.ok(!initialQueue.appeals.some((item) => item.id === appeal.id));
  await mutate("staff/reports/decide", initial.cookie, staff, { id: absent.reportId, outcome: "RESTRICT", reason }, 409);
  await mutate("staff/reports/decide", initial.cookie, staff, { id: absent.reportId, outcome: "DISMISS", reason });
  await mutate("staff/appeals/decide", appellate.cookie, review, { id: appeal.id, status: "REVERSED", reason }, 409);
  await mutate("staff/appeals/decide", appellate.cookie, review, { id: appeal.id, status: "UPHELD", reason });
  const refreshed = await json(path, { cookie: appellate.cookie });
  assert.ok(refreshed.reports.some((item) => item.id === live.reportId));
  assert.ok(!refreshed.reports.some((item) => item.id === absent.reportId));
  assert.ok(!refreshed.appeals.some((item) => item.id === appeal.id));
  const { rows } = await withTestDatabase((client) => client.query(
    'SELECT "action" FROM "AuditLog" WHERE "targetId" IN ($1, $2) ORDER BY "action"', [absent.reportId, appeal.id],
  ));
  assert.deepEqual(rows.map((item) => item.action), ["appeal.UPHELD", "moderation.DISMISS"]);
});

test("community and private group reply notices require both visible comments and visible posts", async () => {
  const users = await Promise.all(Array.from({ length: 4 }, () => signup()));
  const [author, reader, moderator, appellate] = users;
  const [a, r, m, v] = await Promise.all(users.map(({ cookie }, index) => setProfile(cookie, "COMMUNITY", "讨论通知合成验证 " + index)));
  await Promise.all([moderator, appellate].flatMap((user) => [grant(user, "MODERATE"), grant(user, "PRIVATE_REVIEW")]));
  const reason = "合成举报中验证目标的当前可见性。";
  const { id: post } = await mutate("posts/save", author.cookie, a, { kind: "NOTE", title: "社区回复通知测试", topic: "合成回归", body: reason });
  const { id: group } = await mutate("groups/create", author.cookie, a, { name: "群回复通知测试", topic: "合成回归", description: reason, visibility: "PRIVATE" });
  const { id: groupPost } = await mutate("groups/posts", author.cookie, a, { id: group, title: "群回复可见性", body: reason });
  await mutate("groups/invite", author.cookie, a, { id: group, identityId: r.current.id });
  await mutate("groups/join", reader.cookie, r, { id: group });
  const postReply = await mutate("posts/comment", reader.cookie, r, { id: post, body: "社区合成回复。" });
  const groupReply = await mutate("groups/comments", reader.cookie, r, { id: groupPost, body: "私密群合成回复。" });
  const inbox = async () => json("/api/v1/inbox", { cookie: author.cookie });
  const on = (box, reply) => box.items.filter((notice) => notice.targetPath.endsWith("#comment-" + reply.id));
  const baseline = await inbox();
  const [postNotice] = on(baseline, postReply);
  const [groupNotice] = on(baseline, groupReply);
  assert.ok(postNotice && groupNotice);
  assert.equal(baseline.unreadCount, 2);
  await mutate("posts/comments/withdraw", reader.cookie, r, { id: postReply.id });
  assert.equal(on(await inbox(), postReply).length, 0);
  await mutate("inbox/read", author.cookie, a, { id: postNotice.id }, 404);
  assert.equal((await inbox()).unreadCount, 1);
  const report = await mutate("reports/create", reader.cookie, r, { id: groupPost, type: "GROUP_POST", reason });
  const decision = await mutate("staff/reports/decide", moderator.cookie, m, { id: report.id, outcome: "RESTRICT", reason });
  assert.equal(on(await inbox(), groupReply).length, 0);
  await mutate("inbox/read", author.cookie, a, { id: groupNotice.id }, 404);
  const appeal = await mutate("cases/appeal", author.cookie, a, { id: decision.id, reason });
  await mutate("staff/appeals/decide", appellate.cookie, v, { id: appeal.id, status: "REVERSED", reason });
  assert.deepEqual(on(await inbox(), groupReply).map(({ id }) => id), [groupNotice.id]);

  await withTestDatabase((client) => client.query('DELETE FROM "GroupPostComment" WHERE "id" = $1', [groupReply.id]));
  assert.equal(on(await inbox(), groupReply).length, 0);
  await mutate("inbox/read", author.cookie, a, { id: groupNotice.id }, 404);
  assert.ok(!(await inbox()).items.some((notice) => notice.targetPath.includes(postReply.id) || notice.targetPath.includes(groupReply.id)));
});
