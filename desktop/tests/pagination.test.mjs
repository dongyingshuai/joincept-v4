import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { json, mutate, req, selectIdentity, setProfile, signup, withTestDatabase } from "./http.mjs";

function nextPage(response) {
  const href = /^<([^>]+)>; rel="next"$/.exec(response.headers.get("link") ?? "")?.[1];
  assert.ok(href);
  return href;
}

test("the discovery and identity-scoped group directories can reach older groups", async () => {
  const { cookie } = await signup();
  await setProfile(cookie, "ACADEMIC", "群目录学术身份");
  const actor = await setProfile(cookie, "COMMUNITY", "群目录社区身份");
  const ids = Array.from({ length: 76 }, () => randomUUID());
  await withTestDatabase(async (client) => {
    await client.query(`INSERT INTO "Group" ("id","creatorId","name","description","topic","visibility","state","createdAt")
      SELECT id,$2,'合成目录群','同毫秒分页','目录测试',visibility::"GroupVisibility",state::"ContentState",TIMESTAMP '2024-02-01'
      FROM unnest($1::text[],$3::text[],$4::text[]) AS groups(id,visibility,state)`,
    [ids, actor.current.id, ids.map((_, i) => i < 38 ? "PUBLIC" : "PRIVATE"), ids.map((_, i) => i === 75 ? "RESTRICTED" : "VISIBLE")]);
    await client.query(`INSERT INTO "GroupMembership" ("groupId","identityId","role","status")
      SELECT id,$2,'OWNER','ACTIVE' FROM unnest($1::text[]) AS groups(id)`, [ids, actor.current.id]);
  });

  const path = "/api/v1/groups?mine=1";
  const first = await req(path, { cookie });
  const after = nextPage(first);
  assert.ok(after.includes("mine=1"));
  const second = await req(after, { cookie });
  const pages = await Promise.all([first.json(), second.json(), json(nextPage(second), { cookie })]);
  assert.deepEqual(pages.map((page) => page.length), [36, 36, 3]);
  assert.deepEqual(pages.flat().map(({ id }) => id), ids.slice(0, 75).sort().reverse());
  await selectIdentity(cookie, "ACADEMIC");
  assert.deepEqual(await json(after, { cookie }), []);
  await req(after, { status: 401 });

  const publicRows = [];
  let discover = "/api/v1/groups";
  do {
    const response = await req(discover);
    publicRows.push(...await response.json());
    discover = /^<([^>]+)>; rel="next"$/.exec(response.headers.get("link") ?? "")?.[1];
  } while (discover && publicRows.length < 300);
  assert.ok(publicRows.every((group) => group.visibility !== "PRIVATE"));
  assert.deepEqual(publicRows.filter((item) => ids.includes(item.id)).map(({ id }) => id), ids.slice(0, 38).sort().reverse());
  const html = await (await req("/groups")).text();
  assert.ok(html.includes("查看更多群组"));
});

test("public social lists and private contacts paginate independently", async () => {
  const { cookie } = await signup();
  const other = await setProfile(cookie, "ACADEMIC", "分页学术身份");
  const actor = await setProfile(cookie, "COMMUNITY", "分页社区身份");
  const accounts = Array.from({ length: 101 }, () => randomUUID());
  const peers = await withTestDatabase(async (client) => {
    await client.query(`INSERT INTO "Account" ("id", "name", "email", "updatedAt")
      SELECT id, '分页合成用户', id || '@example.test', now() FROM unnest($1::text[]) AS a(id)`, [accounts]);
    const { rows } = await client.query(`UPDATE "CommunityProfile" AS p SET "nickname" = '分页联系人'
      FROM "Identity" AS i WHERE i."id" = p."identityId" AND i."accountId" = ANY($1) RETURNING p."identityId" AS id`, [accounts]);
    const ids = rows.map(({ id }) => id);
    for (const [subject, target] of [["id", "$2"], ["$2", "id"]]) {
      await client.query(`INSERT INTO "Follow" ("id", "followerId", "followingId", "createdAt")
        SELECT gen_random_uuid()::text, ${subject}, ${target}, TIMESTAMP '2024-01-01'
        FROM unnest($1::text[]) AS peers(id)`, [ids.slice(0, 31), actor.current.id]);
    }
    await client.query(`INSERT INTO "DirectMessage" ("id", "senderId", "recipientId", "body", "createdAt")
      SELECT gen_random_uuid()::text, id, $2, '会话列表样例', TIMESTAMP '2024-01-01' FROM unnest($1::text[]) AS peers(id)`,
    [ids, actor.current.id]);
    return ids;
  });

  const path = `/api/v1/profiles/${actor.current.id}/social`;
  for (const type of ["followers", "following"]) {
    const first = await req(`${path}?type=${type}`);
    const [head, tail] = await Promise.all([first.json(), json(nextPage(first))]);
    assert.equal(head.length, 30);
    assert.equal(tail.length, 1);
    assert.deepEqual([...head, ...tail].map(({ id }) => id).sort(), peers.slice(0, 31).sort());
    assert.deepEqual(await json(`/api/v1/profiles/${other.current.id}/social?type=${type}`), []);
  }
  const html = await (await req(`/profiles/${actor.current.id}/connections?type=following`)).text();
  assert.ok(html.includes("查看更多"));
  const first = await req("/api/v1/messages", { cookie });
  const next = nextPage(first);
  const [head, tail] = await Promise.all([first.json(), json(next, { cookie })]);
  assert.equal(head.length, 100);
  assert.equal(tail.length, 1);
  assert.deepEqual([...head, ...tail].map(({ person }) => person.id), peers.sort().reverse());
  await selectIdentity(cookie, "ACADEMIC");
  assert.deepEqual(await json(next, { cookie }), []);
});

test("feed cursors include equal timestamps and respect visible topic filters", async () => {
  const { cookie } = await signup();
  const actor = await setProfile(cookie, "COMMUNITY", "分页资料测试");
  const ids = Array.from({ length: 22 }, () => randomUUID());
  await withTestDatabase(async (client) => {
    await client.query(
      `INSERT INTO "Post" ("id", "authorId", "title", "body", "topic", "kind", "state", "createdAt", "updatedAt")
       SELECT id, $2, '同时间分页样例', '测试内容', '分页测试', 'NOTE', status::"ContentState", TIMESTAMP '2024-01-03', now()
       FROM unnest($1::text[], $3::text[]) AS records(id, status)`,
      [ids, actor.current.id, ids.map((_, index) => index === 21 ? "RESTRICTED" : "VISIBLE")],
    );
  });
  const first = await req("/api/v1/posts?topic=" + encodeURIComponent("分页测试"));
  const [items, older] = await Promise.all([first.json(), json(nextPage(first))]);
  assert.equal(items.length, 20);
  assert.equal(older.length, 1);
  assert.deepEqual([...items, ...older].map((row) => row.id), ids.slice(0, 21).sort().reverse());
  const followed = await json(nextPage(first).replace("posts?", "posts?tab=following&"));
  assert.deepEqual(followed, []);
});

test("old thread links stay addressable and honor visibility across posts, papers and private groups", async () => {
  const { cookie } = await signup();
  const actor = await setProfile(cookie, "COMMUNITY", "评论分页测试");
  const post = await mutate("posts/save", cookie, actor, { kind: "NOTE", body: "合成讨论", title: "评论分页样例", topic: "分页" });
  const paper = await mutate("papers/import", cookie, actor, { doi: "10.55555/academic-test-related" });
  const group = await mutate("groups/create", cookie, actor, { visibility: "PRIVATE", name: "私有评论分页", description: "仅测试成员可见", topic: "分页" });
  const groupPost = await mutate("groups/posts", cookie, actor, { id: group.id, title: "群帖分页样例", body: "私密群讨论" });
  const oldest = [randomUUID(), randomUUID(), randomUUID()];
  const replies = [randomUUID(), randomUUID(), randomUUID()];
  const hidden = randomUUID();
  await withTestDatabase(async (client) => {
    const ids = [post.id, paper.id, groupPost.id];
    for (const [index, table] of ["PostComment", "PaperComment", "GroupPostComment"].entries()) {
      const paperFields = table === "PaperComment" ? ', "requestKey", "category"' : "";
      const paperValues = table === "PaperComment" ? ", gen_random_uuid()::text, 'METHOD'" : "";
      const relation = table === "PaperComment" ? "paperId" : "postId";
      await client.query(
        `INSERT INTO "${table}" ("id", "${relation}", "authorId", "body", "createdAt"${paperFields})
         SELECT gen_random_uuid()::text, $1, $2, '分页中的较新评论', TIMESTAMP '2024-01-03'${paperValues} FROM generate_series(1, 81)`,
        [ids[index], actor.current.id],
      );
      await client.query(
        `INSERT INTO "${table}" ("id", "${relation}", "authorId", "body", "createdAt"${paperFields})
         VALUES ($3, $1, $2, '应可直达的较早评论', TIMESTAMP '2024-01-01'${paperValues})`,
        [ids[index], actor.current.id, oldest[index]],
      );
      await client.query(
        `INSERT INTO "${table}" ("id", "${relation}", "authorId", "parentId", "body", "createdAt"${paperFields})
         VALUES ($3, $1, $2, $4, '回复跨页的父评论', TIMESTAMP '2024-01-04'${paperValues})`,
        [ids[index], actor.current.id, replies[index], oldest[index]],
      );
    }
    await client.query(
      `INSERT INTO "PostComment" ("id", "postId", "authorId", "body", "state", "createdAt")
       VALUES ($1, $2, $3, '已受限评论', 'RESTRICTED', TIMESTAMP '2024-01-01')`,
      [hidden, post.id, actor.current.id],
    );
  });
  const source = `/api/v1/posts/${post.id}`;
  const first = await json(source);
  assert.equal(first.comments.length, 80);
  assert.ok(!first.comments.some((item) => item.id === oldest[0]));
  assert.equal(first.comments.find((item) => item.id === replies[0]).parentLinkId, oldest[0]);
  assert.ok((await json(source + "?before=" + encodeURIComponent(first.next))).comments.some((item) => item.id === oldest[0]));
  assert.ok((await json(source + "?comment=" + oldest[0])).comments.some((item) => item.id === oldest[0]));
  assert.ok(!(await json(source + "?comment=" + hidden)).comments.some((item) => item.id === hidden));
  const html = await (await req(`/posts/${post.id}?comment=${oldest[0]}`)).text();
  assert.ok(html.includes(`id="comment-${oldest[0]}"`));

  const paperPath = `/api/v1/papers/${paper.id}/discussion`;
  const response = await req(paperPath);
  const paperComments = await response.json();
  assert.equal(paperComments.length, 80);
  assert.equal(paperComments.find((item) => item.id === replies[1]).parentLinkId, oldest[1]);
  assert.equal((await json(paperPath + "?comment=" + oldest[1])).find((item) => item.id === replies[1]).parentId, oldest[1]);
  assert.ok((await json(nextPage(response))).some((item) => item.id === oldest[1]));
  assert.ok((await json(paperPath + "?comment=" + oldest[1])).some((item) => item.id === oldest[1]));

  const groupPath = `/api/v1/groups/${group.id}/posts/${groupPost.id}?comment=${oldest[2]}`;
  await req(groupPath, { status: 404 });
  assert.ok((await json(groupPath, { cookie })).comments.some((item) => item.id === oldest[2]));
  const groupBase = groupPath.split("?")[0];
  assert.equal((await json(groupBase, { cookie })).comments.find((item) => item.id === replies[2]).parentLinkId, oldest[2]);
  await withTestDatabase(async (client) => {
    await client.query('UPDATE "PostComment" SET "state" = \'WITHDRAWN\' WHERE "id" = $1', [oldest[0]]);
    await client.query('UPDATE "PaperComment" SET "state" = \'RESTRICTED\' WHERE "id" = $1', [oldest[1]]);
    await client.query('UPDATE "GroupPostComment" SET "state" = \'RESTRICTED\' WHERE "id" = $1', [oldest[2]]);
  });
  const [postAfter, paperAfter, groupAfter] = await Promise.all([json(source), json(paperPath), json(groupBase, { cookie })]);
  for (const [index, comments] of [postAfter.comments, paperAfter, groupAfter.comments].entries()) {
    const reply = comments.find((item) => item.id === replies[index]);
    assert.equal(reply.parentId, null);
    assert.equal(reply.parentLinkId, undefined);
    assert.ok(!JSON.stringify(comments).includes(oldest[index]));
  }
});
