import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { asIdentity, getContext, json, mutate, origin, req, selectIdentity, setProfile, signup } from "./http.mjs";

test("publishing, threaded questions and social data remain identity-scoped", async () => {
  const [owner, reader] = await Promise.all([signup(), signup()]);
  const ownerCommunity = await setProfile(owner.cookie, "COMMUNITY", "方法笔记测试");
  const readerCommunity = await setProfile(reader.cookie, "COMMUNITY", "读者笔名测试");
  const postInput = { title: "可复现研究的测试问题", topic: "质性研究", body: "如何记录原始分析的版本？", kind: "QUESTION" };
  const { id } = await mutate("posts/save", owner.cookie, ownerCommunity, postInput);
  await mutate("profiles/follow", reader.cookie, readerCommunity, { id: ownerCommunity.current.id, active: true });
  await mutate("posts/bookmark", reader.cookie, readerCommunity, { id, active: true });
  await mutate("posts/like", reader.cookie, readerCommunity, { id, active: true });
  const { id: root } = await mutate("posts/comment", reader.cookie, readerCommunity, { id, body: "提交号可用于定位版本。" });
  const { id: reply } = await mutate("posts/comment", owner.cookie, ownerCommunity, { id, parentId: root, body: "谢谢，版本已补充。" });
  await mutate("posts/resolve", reader.cookie, readerCommunity, { id }, 403);
  await mutate("posts/resolve", owner.cookie, ownerCommunity, { id });

  const academic = await setProfile(owner.cookie, "ACADEMIC", "测试作者学术资料");
  await mutate("posts/save", owner.cookie, academic, { ...postInput, id, title: "不能改写社区帖子" }, 403);
  await mutate("profiles/follow", owner.cookie, academic, { id: ownerCommunity.current.id, active: true });
  await mutate("posts/like", owner.cookie, academic, { id, active: true });
  const { post, comments } = await json(`/api/v1/posts/${id}`);
  assert.equal(post.author.id, ownerCommunity.current.id);
  assert.equal(post.likeCount, 1);
  assert.ok(post.resolvedAt);
  assert.equal(comments.find((comment) => comment.id === reply).parentId, root);
  assert.equal(comments.find((comment) => comment.id === reply).author.id, ownerCommunity.current.id);
  const ownerGraph = await json(`/api/v1/profiles/${ownerCommunity.current.id}/social`);
  assert.deepEqual(ownerGraph.followers.map((person) => person.id), [readerCommunity.current.id]);
  assert.ok((await json("/api/v1/posts?tab=following", { cookie: reader.cookie })).some((item) => item.id === id));
  assert.ok((await json("/api/v1/posts?tab=saved", { cookie: reader.cookie })).some((item) => item.id === id));

  const readerAcademic = await setProfile(reader.cookie, "ACADEMIC", "读者学术身份");
  await mutate("posts/like", reader.cookie, readerAcademic, { id, active: true });
  assert.equal((await json(`/api/v1/posts/${id}`)).post.likeCount, 1);
  assert.deepEqual(await json("/api/v1/posts?tab=following", { cookie: reader.cookie }), []);
  assert.deepEqual(await json("/api/v1/posts?tab=saved", { cookie: reader.cookie }), []);
  const theProfile = await req(`/profiles/${academic.current.id}`);
  assert.ok(!(await theProfile.text()).includes(postInput.title));

  await selectIdentity(owner.cookie, "COMMUNITY");
  const current = await getContext(owner.cookie);
  await mutate("posts/save", owner.cookie, current, { id, ...postInput, title: "更新后的测试问题" });
  assert.equal((await json(`/api/v1/posts/${id}`)).post.title, "更新后的测试问题");
  await mutate("posts/withdraw", owner.cookie, current, { id });
  await req(`/api/v1/posts/${id}`, { status: 404 });
});

test("multipart images are stored, normalized and removed from public access with the post", async () => {
  const { cookie } = await signup();
  const ctx = await setProfile(cookie, "COMMUNITY", "图文测试");
  const png = await sharp({ create: { width: 6, height: 6, channels: 3, background: "#3144af" } }).png().toBuffer();
  const form = new FormData();
  for (const [key, value] of Object.entries({
    ...asIdentity(ctx), title: "带附件的科研动态", body: "合成图片", topic: "图像", kind: "NOTE",
  })) form.set(key, String(value));
  form.set("image", new Blob([png], { type: "image/png" }), "plot.png");
  const saved = await fetch(`${origin}/api/v1/posts/save`, { method: "POST", headers: { origin, cookie }, body: form });
  assert.equal(saved.status, 200, await saved.clone().text());
  const { id } = await saved.json();
  const { post } = await json(`/api/v1/posts/${id}`);
  const image = await req(`/api/v1/media/${post.imageId}`);
  assert.equal(image.headers.get("content-type"), "image/webp");
  assert.equal((await sharp(await image.arrayBuffer()).metadata()).width, 6);
  await mutate("posts/withdraw", cookie, ctx, { id });
  await req(`/api/v1/media/${post.imageId}`, { status: 404 });
});
