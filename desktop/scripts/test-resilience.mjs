import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { readdir, readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import smtpServer from "smtp-server";
import pg from "pg";

export async function verifyNotificationUpgrades(connectionString) {
  const source = new URL(connectionString);
  assert.equal(source.hostname, "127.0.0.1");
  assert.equal(source.pathname, "/academic_upgrade");
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    const migrations = new URL("../prisma/migrations/", import.meta.url);
    const target = "202611200012_paper_notification_visibility";
    const apply = async (name) => client.query(await readFile(new URL(name + "/migration.sql", migrations), "utf8"));
    const directories = (await readdir(migrations, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
    for (const name of directories.sort().filter((name) => name < target)) await apply(name);
    const account = randomUUID();
    await client.query('INSERT INTO "Account" ("id","name","email","updatedAt") VALUES ($1,$2,$3,now())',
      [account, "迁移合成账号", `${account}@example.test`]);
    const { rows: [{ id: identity }] } = await client.query(
      'SELECT "id" FROM "Identity" WHERE "accountId" = $1 AND "kind" = \'COMMUNITY\'', [account],
    );
    const [paper, other, comment] = Array.from({ length: 3 }, () => randomUUID());
    await client.query(`INSERT INTO "Paper" ("id","source","sourceId","title")
      SELECT id, 'upgrade-fixture', id, '迁移合成论文' FROM unnest($1::text[]) AS ids(id)`, [[paper, other]]);
    await client.query(`INSERT INTO "PaperComment" ("id","paperId","authorId","requestKey","body","category")
      VALUES ($1,$2,$3,$4,'迁移期间保留的合成评论','METHOD')`, [comment, paper, identity, randomUUID()]);
    const values = [
      [comment, paper, "PAPER_COMMENT"],
      [comment, paper, "PAPER_REPLY"],
      [comment, other, "PAPER_REPLY"],
      [randomUUID(), paper, "PAPER_COMMENT"],
      [comment, paper, "FOLLOW"],
    ];
    // The same identity has at most one notice per event and kind.
    const secondAccount = randomUUID();
    await client.query('INSERT INTO "Account" ("id","name","email","updatedAt") VALUES ($1,$2,$3,now())',
      [secondAccount, "迁移合成接收账号", `${secondAccount}@example.test`]);
    const { rows: [{ id: secondIdentity }] } = await client.query(
      'SELECT "id" FROM "Identity" WHERE "accountId" = $1 AND "kind" = \'COMMUNITY\'', [secondAccount],
    );
    const noticeIds = [];
    for (const [index, [event, work, kind]] of values.entries()) {
      const id = randomUUID();
      noticeIds.push(id);
      await client.query(`INSERT INTO "Notification" ("id","eventId","recipientId","kind","targetPath","paperId","deliveredAt")
        VALUES ($1,$2,$3,$4,$5,$6,now())`, [id, event, index === 2 ? secondIdentity : identity, kind, "/papers/" + work, work]);
    }
    await apply(target);
    const links = await client.query('SELECT "id","paperCommentId","deliveredAt" FROM "Notification"');
    const byId = new Map(links.rows.map((row) => [row.id, row]));
    assert.deepEqual(noticeIds.map((id) => byId.get(id).paperCommentId), [comment, comment, null, null, null]);
    assert.ok(links.rows.every((row) => row.deliveredAt instanceof Date));
    await client.query('DELETE FROM "PaperComment" WHERE "id" = $1', [comment]);
    assert.equal((await client.query('SELECT 1 FROM "Notification" WHERE "paperCommentId" IS NULL')).rowCount, values.length);
    console.log("Migration 011 to 012 preserved valid legacy paper notices and ignored mismatched or missing targets.");

    const group = randomUUID();
    await client.query(`INSERT INTO "Group" ("id","creatorId","name","description","topic","visibility")
      VALUES ($1,$2,'迁移合成群组','迁移说明','迁移验证','APPLY')`, [group, identity]);
    const groupPaths = ["/groups/" + group, "/groups/" + randomUUID(), "/inbox/invitations"];
    const noticeIdsForGroup = [];
    for (const path of groupPaths) {
      const id = randomUUID();
      noticeIdsForGroup.push(id);
      await client.query(`INSERT INTO "Notification" ("id","eventId","recipientId","kind","targetPath","deliveredAt")
        VALUES ($1,$2,$3,'GROUP',$4,now())`, [id, randomUUID(), secondIdentity, path]);
    }
    await apply("202611200013_group_application_notification_scope");
    const scoped = await client.query('SELECT "id","groupId" FROM "Notification" WHERE "id" = ANY($1::text[])', [noticeIdsForGroup]);
    const scopeById = new Map(scoped.rows.map((row) => [row.id, row.groupId]));
    assert.deepEqual(noticeIdsForGroup.map((id) => scopeById.get(id)), [group, null, null]);
    console.log("Migration 012 to 013 scoped existing group decisions without adding scope to missing groups or invitation links.");

    const [post, postComment, groupPost, groupComment] = Array.from({ length: 4 }, () => randomUUID());
    await client.query(`INSERT INTO "Post" ("id","authorId","title","body","topic","kind","updatedAt")
      VALUES ($1,$2,'迁移合成动态','迁移正文','迁移验证','NOTE',now())`, [post, identity]);
    await client.query(`INSERT INTO "GroupPost" ("id","groupId","authorId","title","body")
      VALUES ($1,$2,$3,'迁移合成讨论','迁移讨论正文')`, [groupPost, group, identity]);
    await client.query(`INSERT INTO "PostComment" ("id","postId","authorId","body")
      VALUES ($1,$2,$3,'迁移合成动态回复')`, [postComment, post, secondIdentity]);
    await client.query(`INSERT INTO "GroupPostComment" ("id","postId","authorId","body")
      VALUES ($1,$2,$3,'迁移合成群回复')`, [groupComment, groupPost, secondIdentity]);
    const postTarget = `/posts/${post}#comment-${postComment}`;
    const groupTarget = `/groups/${group}/posts/${groupPost}?comment=${groupComment}#comment-${groupComment}`;
    const targets = [
      [postComment, "POST_REPLY", postTarget, null, identity],
      [groupComment, "GROUP", groupTarget, group, identity],
      [postComment, "POST_REPLY", postTarget.replace(post, randomUUID()), null, secondIdentity],
      [groupComment, "GROUP", groupTarget, null, secondIdentity],
    ];
    const replyNoticeIds = [];
    for (const [event, kind, path, scopeId, recipient] of targets) {
      const id = randomUUID();
      replyNoticeIds.push(id);
      await client.query(`INSERT INTO "Notification" ("id","eventId","recipientId","kind","targetPath","groupId","deliveredAt")
        VALUES ($1,$2,$3,$4,$5,$6,now())`, [id, event, recipient, kind, path, scopeId]);
    }
    await apply("202611200014_reply_notification_visibility");
    const bound = await client.query('SELECT "id","postCommentId","groupPostCommentId" FROM "Notification" WHERE "id" = ANY($1::text[])', [replyNoticeIds]);
    const boundById = new Map(bound.rows.map(({ id, postCommentId, groupPostCommentId }) => [id, [postCommentId, groupPostCommentId]]));
    assert.deepEqual(replyNoticeIds.map((id) => boundById.get(id)), [[postComment, null], [null, groupComment], [null, null], [null, null]]);
    console.log("Migration 013 to 014 linked old community and group replies only when their paths match their actual discussion.");
  } finally {
    await client.end();
  }
}

export async function verifyResilience({ env, restoreDatabase, restartApp }) {
  const origin = env.APP_URL;
  async function request(path, { body, cookie, status = 200 } = {}) {
    const response = await fetch(origin + path, {
      method: body ? "POST" : "GET", redirect: "manual", signal: AbortSignal.timeout(10000),
      headers: { origin, ...(body && { "Content-Type": "application/json" }), ...(cookie && { cookie }) },
      body: body && JSON.stringify(body),
    });
    assert.equal(response.status, status, path);
    return response;
  }
  const readerEmail = `restore-${randomUUID()}@example.test`;
  const password = `test-${randomUUID()}`;
  const registration = await request("/api/auth/sign-up/email", { body: { email: readerEmail, password, name: "恢复验收账号" } });
  const cookie = registration.headers.getSetCookie()[0].split(";")[0];
  const context = await (await request("/api/v1/identity", { cookie })).json();
  const expected = { expectedIdentity: context.current.id, expectedRevision: context.revision };
  const write = (path, fields) => request("/api/v1/" + path, { cookie, body: { ...expected, ...fields } });
  await write("profiles/edit", { name: "恢复验收笔名" });
  const post = await (await write("posts/save", { title: "冷备恢复的科研记录", topic: "恢复", body: "已持久化的测试数据。", kind: "NOTE" })).json();
  const paper = await (await write("papers/import", { doi: "10.55555/academic-test" })).json();
  const comment = await (await write("papers/comment", {
    id: paper.id, body: "用于验证中断后的任务投递。", requestKey: randomUUID(), category: "QUESTION",
  })).json();
  const recipientSession = await request("/api/auth/sign-up/email", {
    body: { email: `restore-dm-${randomUUID()}@example.test`, password, name: "恢复验收收件账号" },
  });
  const recipientCookie = recipientSession.headers.getSetCookie()[0].split(";")[0];
  const recipient = await (await request("/api/v1/identity", { cookie: recipientCookie })).json();
  await request("/api/v1/profiles/edit", { cookie: recipientCookie, body: {
    expectedIdentity: recipient.current.id, expectedRevision: recipient.revision, name: "恢复验收收件人",
  } });
  const delivery = { id: recipient.current.id, requestKey: randomUUID(), body: "验证重启后私信保持单次投递。" };
  const sent = await (await write("messages/send", delivery)).json();

  async function interruptedWork() {
    const client = new pg.Client({ connectionString: env.DATABASE_URL });
    await client.connect();
    try {
      await client.query(
        'INSERT INTO "Notification" ("id", "eventId", "recipientId", "kind", "targetPath", "paperId", "paperCommentId") VALUES ($1, $2, $3, $4, $5, $6, $2)',
        [randomUUID(), comment.id, context.current.id, "PAPER_REPLY", `/papers/${paper.id}?comment=${comment.id}#comment-${comment.id}`, paper.id],
      );
    } finally {
      await client.end();
    }
  }
  await restoreDatabase(interruptedWork);
  const saved = await (await request(`/api/v1/posts/${post.id}`)).json();
  assert.equal(saved.post.title, "冷备恢复的科研记录");
  const thread = await (await request(`/api/v1/papers/${paper.id}/discussion`)).json();
  assert.ok(thread.some((item) => item.id === comment.id));
  for (let attempt = 0; attempt < 2; attempt++) {
    const inbox = await (await request("/api/v1/inbox", { cookie })).json();
    assert.equal(inbox.items.filter((item) => item.targetPath.endsWith("#comment-" + comment.id)).length, 1);
  }
  assert.deepEqual(await (await write("messages/send", delivery)).json(), sent);
  const restoredMessages = await (await request(`/api/v1/messages/${context.current.id}`, { cookie: recipientCookie })).json();
  assert.deepEqual(restoredMessages.messages.map(({ id }) => id), [sent.id]);
  const restoredInbox = await (await request("/api/v1/inbox", { cookie: recipientCookie })).json();
  assert.equal(restoredInbox.items.filter(({ kind }) => kind === "DIRECT_MESSAGE").length, 1);
  console.log("Cold PostgreSQL restore, durable session, content and queued delivery recovery passed.");

  const received = [];
  const mail = new smtpServer.SMTPServer({
    disabledCommands: ["AUTH", "STARTTLS"],
    onData(stream, _session, callback) {
      const chunks = [];
      stream.on("data", (chunk) => chunks.push(chunk));
      stream.on("end", () => {
        received.push(Buffer.concat(chunks).toString("utf8"));
        callback();
      });
      stream.on("error", callback);
    },
  });
  mail.listen(0, "127.0.0.1");
  await once(mail.server, "listening");
  async function mailLink(index) {
    for (let n = 0; n < 30 && received.length <= index; n++) await delay(100);
    assert.ok(received[index], "Missing expected test message");
    const [headers, ...rest] = received[index].split(/\r?\n\r?\n/);
    let text = rest.join("\n\n");
    if (/Content-Transfer-Encoding: base64/i.test(headers)) text = Buffer.from(text, "base64").toString("utf8");
    else if (/Content-Transfer-Encoding: quoted-printable/i.test(headers)) text = text.replace(/=\r?\n/g, "").replace(/=([0-9a-f]{2})/gi, (_, value) => String.fromCharCode(parseInt(value, 16)));
    const link = new URL(text.trim());
    assert.equal(link.origin, origin);
    return link.pathname + link.search;
  }
  try {
    await restartApp({ SMTP_URL: `smtp://127.0.0.1:${mail.server.address().port}`, MAIL_FROM: "local@example.test", ACADEMIC_SITE_NAME: "科研验收站" });
    const ready = await request("/api/ready");
    assert.deepEqual(await ready.json(), { status: "ready" });
    assert.match(await (await request("/")).text(), /<title>科研验收站<\/title>/);
    assert.match(await (await request("/resend-verification")).text(), /重发验证邮件/);
    const email = `smtp-${randomUUID()}@example.test`;
    await request("/api/auth/sign-up/email", { body: { email, password, name: "验收邮件账号", callbackURL: "/login" } });
    await request("/api/auth/sign-in/email", { body: { email, password }, status: 403 });
    await mailLink(0);
    await request("/api/auth/send-verification-email", { body: { email, callbackURL: "/login" } });
    await request(await mailLink(1), { status: 302 });
    const session = await request("/api/auth/sign-in/email", { body: { email, password } });
    const oldToken = session.headers.getSetCookie()[0].split(";")[0];
    await request("/api/auth/request-password-reset", { body: { email, redirectTo: "/reset-password" } });
    const redirect = await request(await mailLink(2), { status: 302 });
    const token = new URL(redirect.headers.get("location"), origin).searchParams.get("token");
    assert.ok(token);
    const newPassword = `changed-${randomUUID()}`;
    await request("/api/auth/reset-password", { body: { token, newPassword } });
    assert.equal(await (await request("/api/auth/get-session", { cookie: oldToken })).json(), null);
    await request("/api/auth/sign-in/email", { body: { email, password }, status: 401 });
    await request("/api/auth/sign-in/email", { body: { email, password: newPassword } });
    console.log("Loopback SMTP verification and resend, password recovery and old session revocation passed.");
  } finally {
    await new Promise((resolve) => mail.close(resolve));
  }
}
