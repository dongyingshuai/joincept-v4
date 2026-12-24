import assert from "node:assert/strict";
import { test } from "node:test";
import { json, selectIdentity, setProfile, signup, withTestDatabase } from "./http.mjs";

test("inbox and private-message history use identity-scoped cursors and retain older contacts", async () => {
  const [receiver, earliest, latest] = await Promise.all([signup(), signup(), signup()]);
  const [current, old, newContact] = await Promise.all([
    setProfile(receiver.cookie, "COMMUNITY", "私信历史账号"),
    setProfile(earliest.cookie, "COMMUNITY", "较早联系人"),
    setProfile(latest.cookie, "COMMUNITY", "近期联系人"),
  ]);
  await withTestDatabase(async (client) => {
    await client.query(
      `INSERT INTO "DirectMessage" ("id","senderId","recipientId","body","createdAt")
       VALUES (gen_random_uuid()::text,$1,$2,'较早联系人的消息', TIMESTAMP '2024-01-01')`,
      [old.current.id, current.current.id],
    );
    await client.query(
      `INSERT INTO "DirectMessage" ("id","senderId","recipientId","body","createdAt")
       SELECT gen_random_uuid()::text,$1,$2,'同一联系人的多条消息', TIMESTAMP '2024-01-02' FROM generate_series(1, 201)`,
      [newContact.current.id, current.current.id],
    );
    await client.query(
      `INSERT INTO "Notification" ("id","recipientId","eventId","directMessageId","kind","targetPath","createdAt","deliveredAt")
       SELECT gen_random_uuid()::text,$1,"id","id",'DIRECT_MESSAGE',$2,TIMESTAMP '2024-01-02',now()
       FROM "DirectMessage" WHERE "recipientId" = $1 AND "senderId" = $3 ORDER BY "id" LIMIT 81`,
      [current.current.id, "/messages/" + newContact.current.id, newContact.current.id],
    );
    await client.query(
      `INSERT INTO "Notification" ("id","recipientId","eventId","kind","targetPath","deliveredAt")
       VALUES (gen_random_uuid()::text,$1,gen_random_uuid()::text,'DIRECT_MESSAGE',$2,now())`,
      [current.current.id, "/messages/" + newContact.current.id],
    );
  });
  const get = (path) => json(path, { cookie: receiver.cookie });
  const contacts = await get("/api/v1/messages");
  assert.deepEqual(contacts.map((item) => item.person.id), [newContact.current.id, old.current.id]);
  const messagePath = "/api/v1/messages/" + newContact.current.id;
  const latest100 = await get(messagePath);
  const before = "?before=" + encodeURIComponent(latest100.next);
  const preceding = await get(messagePath + before);
  assert.equal(latest100.messages.length, 100);
  assert.equal(preceding.messages.length, 100);
  assert.equal(new Set([...latest100.messages, ...preceding.messages].map((item) => item.id)).size, 200);

  const inbox = await get("/api/v1/inbox");
  const notificationPage = "?before=" + encodeURIComponent(inbox.next);
  assert.equal(inbox.items.length, 80);
  assert.equal(inbox.unreadCount, 81);
  assert.equal((await get("/api/v1/inbox" + notificationPage)).items.length, 1);
  await selectIdentity(receiver.cookie, "ACADEMIC");
  assert.deepEqual((await get(messagePath + before)).messages, []);
  assert.deepEqual((await get("/api/v1/inbox" + notificationPage)).items, []);
  assert.deepEqual(await get("/api/v1/messages"), []);
});
