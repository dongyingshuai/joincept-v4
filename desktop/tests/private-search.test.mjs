import assert from "node:assert/strict";
import { test } from "node:test";
import { json, mutate, req, selectIdentity, setProfile, signup } from "./http.mjs";
import { seedApprovedClaims } from "./verification-fixtures.mjs";

const endpoint = (path, query) => `/api/v1/${path}/search?${new URLSearchParams(query)}`;
const search = async (path, q, cookie, scope) =>
  (await json(endpoint(path, { q, ...(scope && { scope }) }), { cookie })).results;

test("message search matches only current identity's visible messages, contacts and notifications", async () => {
  const [sender, viewer, other] = await Promise.all([signup(), signup(), signup()]);
  const writer = await setProfile(sender.cookie, "COMMUNITY", "私信范围联系人甲");
  const outsider = await setProfile(other.cookie, "COMMUNITY", "无关联系人甲");
  const academics = await setProfile(viewer.cookie, "ACADEMIC", "试读学术");
  const community = await setProfile(viewer.cookie, "COMMUNITY", "试读社区");
  const direct = await mutate("messages/send", sender.cookie, writer, {
    id: community.current.id, body: "筛查专用：请核对样方位置。",
  });
  await mutate("messages/send", other.cookie, outsider, {
    id: academics.current.id, body: "筛查专用：学术身份记录。",
  });
  const group = await mutate("groups/create", viewer.cookie, community, {
    name: "筛查专用研究讨论组", description: "单独授权", topic: "方法", visibility: "PRIVATE",
  });
  await mutate("groups/invite", viewer.cookie, community, { id: group.id, identityId: writer.current.id });
  await mutate("groups/join", sender.cookie, writer, { id: group.id });
  const post = await mutate("groups/posts", viewer.cookie, community, { id: group.id, title: "私密组内讨论", body: "测试。" });
  await mutate("groups/comments", sender.cookie, writer, { id: post.id, body: "筛查专用群组回复" });

  const url = endpoint("messages", { q: "筛查专用" });
  await req(url, { status: 401 });
  const res = await req(url, { cookie: viewer.cookie });
  assert.equal(res.headers.get("cache-control"), "private, no-store");
  const { identityId, results } = await res.json();
  assert.equal(identityId, community.current.id);
  assert.deepEqual(results.messages.map(row => row.id), [direct.id]);
  assert.equal(results.notifications.find(row => row.kind === "GROUP").detail, "筛查专用群组回复");
  const contacts = await search("messages", "联系人甲", viewer.cookie);
  assert.deepEqual(contacts.people.map(person => person.id), [writer.current.id]);
  assert.equal((await json(endpoint("messages", { contact: writer.current.id }), { cookie: viewer.cookie })).results.messages[0].id, direct.id);
  await mutate("messages/withdraw", sender.cookie, writer, { id: direct.id });
  assert.equal((await search("messages", "筛查专用", viewer.cookie)).messages.length, 0);
  assert.equal((await search("messages", "联系人甲", viewer.cookie)).people.length, 0);

  await selectIdentity(viewer.cookie, "ACADEMIC");
  const academic = await search("messages", "筛查专用", viewer.cookie);
  assert.deepEqual(academic.messages.map(row => row.person.id), [outsider.current.id]);
  assert.deepEqual(academic.notifications, []);
  assert.deepEqual((await json(endpoint("messages", { contact: writer.current.id }), { cookie: viewer.cookie })).results.messages, []);
});

test("me search covers owned posts, verified papers, saves, likes and visible reading history by identity", async () => {
  const [member, peer] = await Promise.all([signup(), signup()]);
  const other = await setProfile(peer.cookie, "COMMUNITY", "另一作者");
  const academic = await setProfile(member.cookie, "ACADEMIC", "研究作者");
  const { rows: [claim] } = await seedApprovedClaims(academic.current.id, 1);
  const community = await setProfile(member.cookie, "COMMUNITY", "试读者昵称");
  const publish = (user, actor, title) =>
    mutate("posts/save", user.cookie, actor, { title, body: "用于验证私有范围。", topic: "数据方法", kind: "NOTE" });
  const own = await publish(member, community, "搜索范围自己的帖子");
  const saved = await publish(peer, other, "搜索范围收藏贴");
  const liked = await publish(peer, other, "搜索范围点赞贴");
  const publicOnly = await publish(peer, other, "搜索范围未互动");
  await mutate("posts/bookmark", member.cookie, community, { id: saved.id, active: true });
  await mutate("posts/like", member.cookie, community, { id: liked.id, active: true });
  await mutate("discovery/visit", member.cookie, community, { id: liked.id, kind: "POST_OPEN" });
  await mutate("discovery/visit", member.cookie, community, { id: claim.paperId, kind: "PAPER_OPEN" });
  const groups = await search("me", "搜索范围", member.cookie);
  const ids = scope => groups.find(group => group.scope === scope).items.map(item => item.id);
  assert.deepEqual(ids("posts"), [own.id]);
  assert.deepEqual(ids("saved"), [saved.id]);
  assert.deepEqual(ids("liked"), [liked.id]);
  assert.deepEqual(ids("history"), [liked.id]);
  assert.ok(!JSON.stringify(groups).includes(publicOnly.id));
  assert.deepEqual(await search("me", "核验队列合成论文", member.cookie, "papers"), []);
  const history = await search("me", "核验队列合成论文", member.cookie, "history");
  assert.equal(history[0].items[0].id, claim.paperId);
  await mutate("posts/withdraw", peer.cookie, other, { id: liked.id });
  assert.deepEqual((await search("me", "搜索范围", member.cookie, "history"))[0].items, []);
  assert.deepEqual((await search("me", "搜索范围", member.cookie, "liked"))[0].items, []);
  await selectIdentity(member.cookie, "ACADEMIC");
  assert.ok((await search("me", "搜索范围", member.cookie)).every(group => !group.items.length));
  assert.equal((await search("me", "核验队列合成论文", member.cookie, "papers"))[0].items[0].id, claim.paperId);
});
