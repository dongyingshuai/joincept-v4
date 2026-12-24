import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { getContext, json, mutate, req, selectIdentity, setProfile, signup, withTestDatabase } from "./http.mjs";

test("groups, invitations and roles are scoped to an identity and private access revokes immediately", async () => {
  const [owner, reader] = await Promise.all([signup(), signup()]);
  let ownCommunity = await setProfile(owner.cookie, "COMMUNITY", "社群组长笔名");
  let readerCommunity = await setProfile(reader.cookie, "COMMUNITY", "受邀读者笔名");
  const privateGroup = await mutate("groups/create", owner.cookie, ownCommunity, {
    name: "隐私群组测试", description: "仅邀请成员阅读", topic: "实验方法", visibility: "PRIVATE",
  });
  const post = await mutate("groups/posts", owner.cookie, ownCommunity, { id: privateGroup.id, title: "受保护的测试帖子", body: "独立权限测试。" });
  const privatePath = `/api/v1/groups/${privateGroup.id}`;
  const postPath = `${privatePath}/posts/${post.id}`;
  await req(privatePath, { status: 404 });
  await req(postPath, { cookie: reader.cookie, status: 404 });
  assert.ok(!(await json("/api/v1/groups")).some((group) => group.id === privateGroup.id));
  const hiddenPage = await req(`/groups/${privateGroup.id}`, { status: 404 });
  assert.ok(!(await hiddenPage.text()).includes("隐私群组测试"));

  await mutate("groups/invite", owner.cookie, ownCommunity, { id: privateGroup.id, identityId: readerCommunity.current.id });
  assert.equal((await json("/api/v1/inbox/invitations", { cookie: reader.cookie })).length, 1);
  const readerAcademic = await setProfile(reader.cookie, "ACADEMIC", "受邀者学术身份");
  assert.deepEqual(await json("/api/v1/inbox/invitations", { cookie: reader.cookie }), []);
  await mutate("groups/join", reader.cookie, readerAcademic, { id: privateGroup.id }, 404);
  readerCommunity = await selectIdentity(reader.cookie, "COMMUNITY");
  await mutate("groups/join", reader.cookie, readerCommunity, { id: privateGroup.id });
  const reply = await mutate("groups/comments", reader.cookie, readerCommunity, { id: post.id, body: "受邀成员的答复" });
  const doc = await json(postPath, { cookie: reader.cookie });
  assert.equal(doc.comments[0].id, reply.id);
  const roster = await json(privatePath, { cookie: reader.cookie });
  assert.equal(roster.members.length, 2);
  assert.ok(!JSON.stringify(roster).includes(readerAcademic.current.id));

  const ownerAcademic = await setProfile(owner.cookie, "ACADEMIC", "组长学术身份");
  await req(privatePath, { cookie: owner.cookie, status: 404 });
  await mutate("groups/announce", owner.cookie, ownerAcademic, { id: privateGroup.id, text: "越权公告" }, 404);
  const academicGroup = await mutate("groups/create", owner.cookie, ownerAcademic, {
    name: "方法申请组测试", description: "由另一身份管理", topic: "质性分析", visibility: "APPLY",
  });
  assert.deepEqual((await json("/api/v1/groups?mine=1", { cookie: owner.cookie })).map((group) => group.id), [academicGroup.id]);
  await mutate("groups/join", reader.cookie, readerCommunity, { id: academicGroup.id });
  assert.equal((await json(`/api/v1/groups/${academicGroup.id}`, { cookie: reader.cookie })).canRead, false);
  const membersLink = `/groups/${academicGroup.id}?members=pending#members`;
  const getManagerNotices = async () => (await json("/api/v1/inbox", { cookie: owner.cookie })).items;
  assert.ok((await getManagerNotices()).some((item) => item.targetPath === membersLink));
  await withTestDatabase((client) => client.query('UPDATE "Notification" SET "targetPath" = $1 WHERE "recipientId" = $2 AND "targetPath" = $3',
    [`/groups/${academicGroup.id}#members`, ownerAcademic.current.id, membersLink]));
  assert.ok((await getManagerNotices()).some((item) => item.targetPath === membersLink));
  await mutate("groups/members/manage", owner.cookie, ownerAcademic, { id: academicGroup.id, identityId: readerCommunity.current.id, action: "approve" });
  const approvalPath = `/groups/${academicGroup.id}`;
  const readerNotices = async () => (await json("/api/v1/inbox", { cookie: reader.cookie })).items;
  const approval = (await readerNotices()).find((item) => item.targetPath === approvalPath);
  assert.ok(approval);
  await mutate("groups/members/manage", owner.cookie, ownerAcademic, { id: academicGroup.id, identityId: readerCommunity.current.id, action: "promote" });
  await mutate("groups/announce", reader.cookie, readerCommunity, { id: academicGroup.id, text: "管理员可以更新公告" });
  assert.equal((await json(`/api/v1/groups/${academicGroup.id}`, { cookie: reader.cookie })).group.announcement, "管理员可以更新公告");
  let otherIdentity = await selectIdentity(reader.cookie, "ACADEMIC");
  assert.ok(!(await readerNotices()).some((item) => item.id === approval.id));
  await mutate("groups/join", reader.cookie, otherIdentity, { id: academicGroup.id });
  await mutate("groups/members/manage", owner.cookie, ownerAcademic, { id: academicGroup.id, identityId: otherIdentity.current.id, action: "approve" });
  assert.equal((await json(`/api/v1/groups/${academicGroup.id}`, { cookie: reader.cookie })).group.memberCount, 3);
  readerCommunity = await selectIdentity(reader.cookie, "COMMUNITY");
  await mutate("groups/leave", reader.cookie, readerCommunity, { id: academicGroup.id });
  assert.ok(!(await readerNotices()).some((item) => item.id === approval.id));
  await mutate("inbox/read", reader.cookie, readerCommunity, { id: approval.id }, 404);
  await mutate("groups/join", reader.cookie, readerCommunity, { id: academicGroup.id });
  await mutate("groups/members/manage", owner.cookie, ownerAcademic, { id: academicGroup.id, identityId: readerCommunity.current.id, action: "reject" });
  const rejection = (await readerNotices()).find((item) => item.targetPath === approvalPath + "?application=rejected");
  assert.ok(rejection);
  await mutate("inbox/read", reader.cookie, readerCommunity, { id: rejection.id });
  otherIdentity = await selectIdentity(reader.cookie, "ACADEMIC");
  assert.ok((await readerNotices()).some((item) => item.targetPath === approvalPath && item.id !== approval.id));
  assert.ok(!(await readerNotices()).some((item) => item.id === rejection.id));
  assert.equal((await json(`/api/v1/groups/${academicGroup.id}`, { cookie: reader.cookie })).isMember, true);
  const publicGroup = await mutate("groups/create", owner.cookie, ownerAcademic, {
    name: "公开加入测试", description: "公开群无需审核", topic: "实库验证", visibility: "PUBLIC",
  });
  assert.equal((await mutate("groups/join", reader.cookie, otherIdentity, { id: publicGroup.id })).status, "ACTIVE");
  readerCommunity = await selectIdentity(reader.cookie, "COMMUNITY");

  ownCommunity = await selectIdentity(owner.cookie, "COMMUNITY");
  await mutate("groups/announce", owner.cookie, ownCommunity, { id: privateGroup.id, text: "私密公告" });
  assert.ok((await json("/api/v1/inbox", { cookie: reader.cookie })).items.some((item) => item.targetPath.includes(privateGroup.id)));
  await mutate("groups/members/manage", owner.cookie, ownCommunity, { id: privateGroup.id, identityId: readerCommunity.current.id, action: "remove" });
  await req(postPath, { cookie: reader.cookie, status: 404 });
  assert.ok(!(await json("/api/v1/inbox", { cookie: reader.cookie })).items.some((item) => item.targetPath.includes(privateGroup.id)));
  await mutate("groups/join", reader.cookie, readerCommunity, { id: privateGroup.id }, 404);
  assert.equal((await json(privatePath, { cookie: owner.cookie })).group.memberCount, 1);
  assert.equal((await getContext(owner.cookie)).current.id, ownCommunity.current.id);

  await withTestDatabase(async (client) => {
    await client.query('UPDATE "Group" SET "state" = \'WITHDRAWN\' WHERE "id" = $1', [academicGroup.id]);
    await client.query(`INSERT INTO "Notification" ("id","eventId","recipientId","kind","targetPath","deliveredAt")
      VALUES ($1,$2,$3,'GROUP',$4,now())`, [randomUUID(), randomUUID(), readerCommunity.current.id, approvalPath]);
  });
  assert.ok(!(await readerNotices()).some((item) => item.targetPath.startsWith(approvalPath)));
  await mutate("inbox/read", reader.cookie, readerCommunity, { id: rejection.id }, 404);
  await req("/api/v1" + approvalPath, { cookie: reader.cookie, status: 404 });
});

test("private messages are visible only to participating identities and security events are account-level", async () => {
  const [sender, receiver] = await Promise.all([signup(), signup()]);
  const [s, r] = await Promise.all([
    setProfile(sender.cookie, "COMMUNITY", "私信发件测试"),
    setProfile(receiver.cookie, "COMMUNITY", "私信收件测试"),
  ]);
  await mutate("messages/send", sender.cookie, s, { id: r.current.id, body: "身份隔离的测试私信" });
  const path = `/api/v1/messages/${s.current.id}`;
  const conversation = await json(path, { cookie: receiver.cookie });
  assert.equal(conversation.messages[0].body, "身份隔离的测试私信");
  await req(path, { status: 401 });
  assert.equal((await json("/api/v1/inbox", { cookie: receiver.cookie })).items[0].kind, "DIRECT_MESSAGE");
  const before = await json("/api/v1/account/security", { cookie: receiver.cookie });
  await setProfile(receiver.cookie, "ACADEMIC", "收件人另一身份");
  assert.deepEqual((await json(path, { cookie: receiver.cookie })).messages, []);
  assert.deepEqual(await json("/api/v1/inbox", { cookie: receiver.cookie }), { items: [], unreadCount: 0 });
  const after = await json("/api/v1/account/security", { cookie: receiver.cookie });
  assert.deepEqual(before, after);
  assert.ok(before.some((entry) => entry.kind === "SESSION_STARTED"));
});

test("an in-flight group reply is denied when revocation commits first", async () => {
  const [owner, member] = await Promise.all([signup(), signup()]);
  const [o, m] = await Promise.all([
    setProfile(owner.cookie, "ACADEMIC", "撤权竞态研究员"), setProfile(member.cookie, "COMMUNITY", "撤权竞态成员"),
  ]);
  const group = await mutate("groups/create", owner.cookie, o, { name: "并发撤权测试群", description: "事务测试", topic: "测试", visibility: "PRIVATE" });
  const post = await mutate("groups/posts", owner.cookie, o, { id: group.id, title: "并发撤权测试帖", body: "仅成员可见" });
  await mutate("groups/invite", owner.cookie, o, { id: group.id, identityId: m.current.id });
  await mutate("groups/join", member.cookie, m, { id: group.id });

  await withTestDatabase(async (client) => {
    await client.query("BEGIN");
    await client.query(`SELECT "id" FROM "Group" WHERE "id" = $1 FOR UPDATE`, [group.id]);
    await client.query(`UPDATE "GroupMembership" SET "status" = 'LEFT' WHERE "groupId" = $1 AND "identityId" = $2`, [group.id, m.current.id]);
    const attemptedReply = mutate("groups/comments", member.cookie, m, { id: post.id, body: "撤权后不得持久化" }, 404);
    attemptedReply.catch(() => {});
    let blocked = false;
    try {
      for (let i = 0; i < 60 && !blocked; i++) {
        const { rows } = await client.query(`SELECT EXISTS (
          SELECT 1 FROM pg_stat_activity WHERE pg_backend_pid() = ANY(pg_blocking_pids(pid))
        ) AS blocked`);
        blocked = rows[0].blocked;
        if (!blocked) await delay(30);
      }
      assert.ok(blocked, "The API write must reach the group lock before revocation commits");
    } finally {
      await client.query("COMMIT");
    }
    assert.deepEqual(await attemptedReply, { error: "missing" });
    assert.equal((await client.query(`SELECT 1 FROM "GroupPostComment" WHERE "postId" = $1`, [post.id])).rowCount, 0);
  });
  await req(`/api/v1/groups/${group.id}/posts/${post.id}`, { cookie: member.cookie, status: 404 });
});

test("group discussion and roster cursors keep visibility and management permission", async () => {
  const [owner, reader] = await Promise.all([signup(), signup()]);
  const [o, r] = await Promise.all([
    setProfile(owner.cookie, "COMMUNITY", "群分页负责人"), setProfile(reader.cookie, "COMMUNITY", "群分页普通成员"),
  ]);
  const input = { description: "合成群组分页验证", topic: "方法" };
  const privateGroup = await mutate("groups/create", owner.cookie, o, { ...input, name: "私密讨论分页群", visibility: "PRIVATE" });
  const gated = await mutate("groups/create", owner.cookie, o, { ...input, name: "待审申请分页群", visibility: "APPLY" });
  await mutate("groups/join", reader.cookie, r, { id: gated.id });
  await mutate("groups/members/manage", owner.cookie, o, { id: gated.id, identityId: r.current.id, action: "approve" });

  const posts = Array.from({ length: 38 }, () => randomUUID());
  const pending = await withTestDatabase(async (client) => {
    await client.query(`INSERT INTO "GroupPost" ("id","groupId","authorId","title","body","state","createdAt")
      SELECT id,$2,$3,'同时间群讨论','用于检查分页',status::"ContentState",TIMESTAMP '2024-01-01'
      FROM unnest($1::text[],$4::text[]) AS entries(id,status)`, [posts, privateGroup.id, o.current.id, posts.map((_, i) => i === 37 ? "RESTRICTED" : "VISIBLE")]);
    const ids = Array.from({ length: 62 }, () => randomUUID());
    await client.query(`INSERT INTO "Account" ("id","name","email","updatedAt")
      SELECT id,'群分页样例',id || '@example.test',now() FROM unnest($1::text[]) AS entries(id)`, [ids]);
    const { rows } = await client.query(`UPDATE "CommunityProfile" AS p SET "nickname" = '群分页样例'
      FROM "Identity" AS i WHERE i."id" = p."identityId" AND i."accountId" = ANY($1) RETURNING p."identityId" AS id`, [ids]);
    const identities = rows.map(({ id }) => id);
    await client.query(`INSERT INTO "GroupMembership" ("groupId","identityId","status","createdAt")
      SELECT $1,id,status::"MemberState",TIMESTAMP '2024-01-01' FROM unnest($2::text[],$3::text[]) AS entries(id,status)`,
    [gated.id, identities, identities.map((_, i) => i < 31 ? "PENDING" : "ACTIVE")]);
    return identities.slice(0, 31).sort();
  });
  const privatePath = `/api/v1/groups/${privateGroup.id}`;
  const digest = await json(privatePath, { cookie: owner.cookie });
  assert.equal(digest.posts.length, 36);
  const olderPath = `${privatePath}?before=${encodeURIComponent(digest.postsNext)}`;
  const older = await json(olderPath, { cookie: owner.cookie });
  assert.equal(older.posts.length, 1);
  assert.deepEqual([...digest.posts, ...older.posts].map(({ id }) => id), posts.slice(0, 37).sort().reverse());
  await req(olderPath, { cookie: reader.cookie, status: 404 });

  const roster = `/api/v1/groups/${gated.id}?members=active`;
  const listing = await json(roster, { cookie: reader.cookie });
  assert.equal(listing.members.length, 30);
  assert.ok(listing.members.every(({ status }) => status === "ACTIVE"));
  const rest = await json(`${roster}&membersBefore=${encodeURIComponent(listing.membersNext)}`, { cookie: reader.cookie });
  assert.equal(rest.members.length, 3);
  const queue = roster.replace("active", "pending");
  const first = await json(queue, { cookie: owner.cookie });
  assert.equal(first.members.length, 30);
  const nextQueue = `${queue}&membersBefore=${encodeURIComponent(first.membersNext)}`;
  const last = await json(nextQueue, { cookie: owner.cookie });
  assert.deepEqual([...first.members, ...last.members].map(({ identity }) => identity.id), pending);
  const ordinary = await json(nextQueue, { cookie: reader.cookie });
  assert.deepEqual(ordinary.members, []);
  assert.equal(ordinary.membersNext, null);
  const identityId = last.members[0].identity.id;
  await mutate("groups/members/manage", owner.cookie, o, { id: gated.id, identityId, action: "approve" });
  assert.deepEqual((await json(nextQueue, { cookie: owner.cookie })).members, []);
});
