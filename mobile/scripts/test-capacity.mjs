import assert from "node:assert/strict";
import { json, req, selectIdentity, setProfile, signup, withTestDatabase } from "../tests/http.mjs";

const [sender, receiver] = await Promise.all([signup(), signup()]);
const [author, recipient] = await Promise.all([
  setProfile(sender.cookie, "ACADEMIC", "容量作者"),
  setProfile(receiver.cookie, "COMMUNITY", "容量收件人"),
]);
const data = { posts: 12000, papers: 2000, groups: 1200, messages: 6000, repliesPerType: 600 };
await withTestDatabase(async (client) => {
  await client.query(`INSERT INTO "Post" ("id","authorId","title","body","topic","kind","state","createdAt","updatedAt")
    SELECT gen_random_uuid()::text,$1,
      CASE WHEN n % 10 = 0 THEN 'CapacityPulse restricted ' ELSE 'CapacityPulse post ' END || n,
      'Synthetic research content',CASE WHEN n = $2 THEN 'CapacityPulse hidden-only topic' ELSE 'CapacityPulse topic ' || (n % 16) END,
      (CASE WHEN n % 3 = 0 THEN 'QUESTION' ELSE 'NOTE' END)::"PostKind",
      (CASE WHEN n % 10 = 0 THEN 'RESTRICTED' ELSE 'VISIBLE' END)::"ContentState",
      now() - n * interval '1 second',now() FROM generate_series(1,$2::int) AS samples(n)`, [author.current.id, data.posts]);
  await client.query(`INSERT INTO "Paper" ("id","doi","source","sourceId","title","acquiredAt")
    SELECT gen_random_uuid()::text,'10.55555/capacity-' || n,'Fixture',n::text,'CapacityPulse paper ' || n,
      now() - n * interval '1 second' FROM generate_series(1,$1::int) AS samples(n)`, [data.papers]);
  await client.query(`INSERT INTO "Group" ("id","creatorId","name","description","topic","visibility","createdAt")
    SELECT gen_random_uuid()::text,$1,'CapacityPulse group ' || n,'Synthetic group','CapacityPulse',
      (CASE WHEN n % 4 = 0 THEN 'PRIVATE' ELSE 'PUBLIC' END)::"GroupVisibility",
      now() - n * interval '1 second' FROM generate_series(1,$2::int) AS samples(n)`, [author.current.id, data.groups]);
  await client.query(`INSERT INTO "DirectMessage" ("id","senderId","recipientId","body","state","createdAt")
    SELECT gen_random_uuid()::text,$1,$2,
      CASE WHEN n % 20 = 0 THEN 'restricted ' ELSE 'Synthetic message ' END || n,
      (CASE WHEN n % 20 = 0 THEN 'RESTRICTED' ELSE 'VISIBLE' END)::"ContentState",
      now() - n * interval '1 second' FROM generate_series(1,$3::int) AS samples(n)`, [author.current.id, recipient.current.id, data.messages]);
  await client.query(`INSERT INTO "Account" ("id","name","email","updatedAt")
    SELECT 'capacity-scholar-' || n,'CapacityPulse scholar ' || n,'capacity-scholar-' || n || '@example.test',now()
    FROM generate_series(1,22) AS samples(n)`);
  await client.query(`UPDATE "AcademicProfile" AS profile SET "name" = a."name"
    FROM "Identity" AS i JOIN "Account" AS a ON a."id" = i."accountId"
    WHERE i."id" = profile."identityId" AND a."id" LIKE 'capacity-scholar-%'`);
  await client.query(`INSERT INTO "Notification" ("id","recipientId","eventId","directMessageId","kind","targetPath","createdAt","deliveredAt")
    SELECT gen_random_uuid()::text,"recipientId","id","id",'DIRECT_MESSAGE','/messages/' || "senderId","createdAt",now()
    FROM "DirectMessage"`);
  await client.query(`WITH sample AS (
      SELECT "id", "createdAt", row_number() OVER (ORDER BY "createdAt" DESC) AS rank
      FROM "Post" ORDER BY "createdAt" DESC LIMIT $3
    ), replies AS (
      INSERT INTO "PostComment" ("id","postId","authorId","body","state","createdAt")
      SELECT gen_random_uuid()::text,"id",$1,'Synthetic post reply',
        (CASE WHEN rank % 15 = 0 THEN 'WITHDRAWN' ELSE 'VISIBLE' END)::"ContentState","createdAt"
      FROM sample RETURNING "id","postId","createdAt"
    )
    INSERT INTO "Notification" ("id","recipientId","eventId","postCommentId","kind","targetPath","createdAt","deliveredAt")
    SELECT gen_random_uuid()::text,$2,"id","id",'POST_REPLY','/posts/' || "postId" || '#comment-' || "id","createdAt",now() FROM replies`,
    [author.current.id, recipient.current.id, data.repliesPerType]);
  await client.query(`WITH sample AS (
      SELECT "id", "acquiredAt", row_number() OVER (ORDER BY "acquiredAt" DESC) AS rank
      FROM "Paper" ORDER BY "acquiredAt" DESC LIMIT $3
    ), replies AS (
      INSERT INTO "PaperComment" ("id","paperId","authorId","body","state","createdAt","requestKey","category")
      SELECT gen_random_uuid()::text,"id",$1,'Synthetic paper reply',
        (CASE WHEN rank % 10 = 0 THEN 'RESTRICTED' ELSE 'VISIBLE' END)::"ContentState","acquiredAt",gen_random_uuid()::text,'METHOD'
      FROM sample RETURNING "id","paperId","createdAt"
    )
    INSERT INTO "Notification" ("id","recipientId","eventId","paperId","paperCommentId","kind","targetPath","createdAt","deliveredAt","summarized")
    SELECT gen_random_uuid()::text,$2,"id","paperId","id",'PAPER_REPLY','/papers/' || "paperId" || '#comment-' || "id","createdAt",now(),true FROM replies`,
    [author.current.id, recipient.current.id, data.repliesPerType]);
  await client.query(`WITH sample AS (
      SELECT "id", "createdAt", row_number() OVER (ORDER BY "createdAt" DESC) AS rank
      FROM "Group" ORDER BY "createdAt" DESC LIMIT $3
    ), memberships AS (
      INSERT INTO "GroupMembership" ("groupId","identityId","status") SELECT "id",$2,'ACTIVE' FROM sample WHERE rank % 2 = 0
    ), posts AS (
      INSERT INTO "GroupPost" ("id","groupId","authorId","title","body","state","createdAt")
      SELECT gen_random_uuid()::text,"id",$1,'Synthetic group post','Synthetic group content',
        (CASE WHEN rank % 12 = 0 THEN 'RESTRICTED' ELSE 'VISIBLE' END)::"ContentState","createdAt"
      FROM sample RETURNING "id","groupId","createdAt"
    ), replies AS (
      INSERT INTO "GroupPostComment" ("id","postId","authorId","body","state","createdAt")
      SELECT gen_random_uuid()::text,posts."id",$1,'Synthetic group reply',
        (CASE WHEN sample.rank % 10 = 0 THEN 'RESTRICTED' ELSE 'VISIBLE' END)::"ContentState",posts."createdAt"
      FROM posts JOIN sample ON sample."id" = posts."groupId" RETURNING "id","postId","createdAt"
    )
    INSERT INTO "Notification" ("id","recipientId","eventId","groupId","groupPostCommentId","kind","targetPath","createdAt","deliveredAt")
    SELECT gen_random_uuid()::text,$2,r."id",p."groupId",r."id",'GROUP',
      '/groups/' || p."groupId" || '/posts/' || p."id" || '#comment-' || r."id",r."createdAt",now()
    FROM replies r JOIN posts p ON p."id" = r."postId"`,
    [author.current.id, recipient.current.id, data.repliesPerType]);
  await client.query("ANALYZE");
});

const query = "/api/v1/search?q=CapacityPulse";
const groupsPath = "/api/v1/groups";
const messagesPath = `/api/v1/messages/${author.current.id}`;
const inboxPath = "/api/v1/inbox";
const session = { cookie: receiver.cookie };
const results = await json(query);
assert.equal(results.posts.length, 20);
assert.equal(results.questions.length, 20);
assert.ok(results.posts.every(({ title }) => !title.includes("restricted")));
assert.equal(results.papers.length, 20);
assert.equal(results.groups.length, 36);
assert.ok(results.groups.every(({ visibility }) => visibility === "PUBLIC"));
assert.equal(results.academics.length, 20);
assert.equal(results.topics.length, 12);

const totals = { posts: 10800, questions: 3600, papers: 2000, groups: 900, academics: 22, topics: 16 };
for (const [type, total] of Object.entries(totals)) {
  const first = await req(`${query}&type=${type}`);
  assert.equal(first.headers.get("x-total-count"), String(total), type);
  const nextPage = /^<([^>]+)>; rel="next"$/.exec(first.headers.get("link"))?.[1];
  assert.equal(nextPage, `${query}&type=${type}&page=2`);
  const second = await req(nextPage);
  assert.equal(second.headers.get("x-total-count"), String(total), type);
  const [head, tail] = await Promise.all([first.json(), second.json()]);
  assert.ok(tail[type].length);
  assert.deepEqual(Object.keys(tail).filter((key) => tail[key].length), [type]);
  const keys = [...head[type], ...tail[type]].map(item => item.id ?? item.name);
  assert.equal(new Set(keys).size, keys.length, `${type} results must not repeat across pages`);
  if (type === "groups") assert.ok(tail.groups.every(({ visibility }) => visibility === "PUBLIC"));
  if (type === "posts" || type === "questions") assert.ok(tail[type].every(({ title }) => !title.includes("restricted")));
}
const invalidPage = await json(`${query}&type=posts&page=-1`);
assert.deepEqual(invalidPage.posts.map(({ id }) => id), results.posts.map(({ id }) => id));
const combined = await req(`${query}&page=2`);
assert.equal(combined.headers.has("link"), false);
assert.equal(combined.headers.has("x-total-count"), false);
assert.deepEqual(await combined.json(), results);
const literalTopic = await req("/api/v1/search?q=%25&type=topics");
assert.equal(literalTopic.headers.get("x-total-count"), "0");
assert.deepEqual((await literalTopic.json()).topics, []);
assert.equal((await req(`${query}&type=groups`, session)).headers.get("x-total-count"), String(totals.groups));

const groups = await req(groupsPath);
const next = /^<([^>]+)>; rel="next"$/.exec(groups.headers.get("link"))?.[1];
assert.ok(next);
const [firstGroups, moreGroups] = await Promise.all([groups.json(), json(next)]);
assert.equal(new Set([...firstGroups, ...moreGroups].map(({ id }) => id)).size, 72);
assert.ok(moreGroups.every(({ visibility }) => visibility === "PUBLIC"));
const messages = await json(messagesPath, session);
assert.equal(messages.messages.length, 100);
assert.ok(messages.messages.every(({ body }) => !body.startsWith("restricted")));
assert.ok(messages.next);
const inbox = await json(inboxPath, session);
assert.ok(inbox.next);
// 5700 visible DMs, 520 post replies, 540 paper replies and 200 group replies.
assert.equal(inbox.unreadCount, 6960);
const inboxNext = `${inboxPath}?before=${encodeURIComponent(inbox.next)}`;
const earlier = await json(inboxNext, session);
assert.equal(earlier.unreadCount, inbox.unreadCount);
assert.equal(inbox.items.length, 80);
assert.equal(earlier.items.length, 80);
const notices = [...inbox.items, ...earlier.items];
assert.equal(new Set(notices.map(({ id }) => id)).size, notices.length);
assert.deepEqual(new Set(notices.map(({ kind }) => kind)), new Set(["DIRECT_MESSAGE", "POST_REPLY", "PAPER_REPLY", "GROUP"]));
assert.ok(notices.filter(({ summarized }) => summarized).every(({ paperTitle }) => paperTitle.startsWith("CapacityPulse")));
assert.deepEqual(await json(inboxPath, { cookie: sender.cookie }), { items: [], unreadCount: 0 });

async function measure(label, path, options) {
  for (let i = 0; i < 4; i++) await json(path, options);
  const timings = [];
  for (let batch = 0; batch < 10; batch++) {
    timings.push(...await Promise.all(Array.from({ length: 4 }, async () => {
      const start = performance.now();
      await json(path, options);
      return performance.now() - start;
    })));
  }
  timings.sort((a, b) => a - b);
  const percentile = (fraction) => Number(timings[Math.ceil(timings.length * fraction) - 1].toFixed(1));
  console.log(JSON.stringify({ route: label, samples: timings.length, concurrency: 4, p50Ms: percentile(0.5), p95Ms: percentile(0.95) }));
}

console.log(JSON.stringify({ fixtures: data }));
await measure("public-search", query);
await measure("public-post-search-with-total", query + "&type=posts");
await measure("group-directory-next", next);
await measure("private-thread", messagesPath, session);
await measure("private-conversations", "/api/v1/messages", session);
await measure("visible-inbox-next", inboxNext, session);
await selectIdentity(receiver.cookie, "ACADEMIC");
assert.deepEqual((await json(messagesPath, session)).messages, []);
assert.deepEqual(await json(inboxNext, session), { items: [], unreadCount: 0 });
console.log("Capacity and visibility checks passed with isolated synthetic data.");
