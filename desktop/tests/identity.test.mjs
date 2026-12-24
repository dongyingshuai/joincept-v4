import assert from "node:assert/strict";
import { test } from "node:test";
import { getContext, json, mutate, origin, req, selectIdentity, setProfile, signup } from "./http.mjs";

test("identity slots are private and public profiles have an independent allowlist", async () => {
  const { cookie, accountId, email } = await signup();
  const contextResponse = await req("/api/v1/identity", { cookie });
  assert.equal(contextResponse.headers.get("cache-control"), "private, no-store");
  const first = await contextResponse.json();
  assert.equal(first.current.kind, "COMMUNITY");
  assert.equal(first.options.length, 2);
  assert.equal(new Set(first.options.map((item) => item.id)).size, 2);
  assert.equal(new Set(first.options.map((item) => item.kind)).size, 2);
  await req("/api/v1/identity", { status: 401 });
  await req(`/api/v1/profiles/${first.current.id}`, { status: 404 });
  const community = await setProfile(cookie, "COMMUNITY", "科研笔记");
  const academic = await setProfile(cookie, "ACADEMIC", "测试学者");
  const publicProfile = await json(`/api/v1/profiles/${community.current.id}`);
  assert.deepEqual(Object.keys(publicProfile).sort(), ["bio", "id", "kind", "name"].sort());
  assert.equal(publicProfile.name, "科研笔记");
  const page = await req(`/profiles/${community.current.id}`);
  const html = await page.text();
  for (const sensitive of [academic.current.id, accountId, email, "测试学者"]) {
    assert.ok(!JSON.stringify(publicProfile).includes(sensitive));
    assert.ok(!html.includes(sensitive));
  }
});

test("forged identities, stale switches and untrusted origins cannot modify profiles", async () => {
  const [owner, outsider] = await Promise.all([signup(), signup()]);
  const community = await setProfile(owner.cookie, "COMMUNITY", "原社区昵称");
  const outside = await setProfile(outsider.cookie, "COMMUNITY", "另一账号");
  await mutate("profiles/edit", owner.cookie, community, {
    expectedIdentity: outside.current.id, name: "伪造身份",
  }, 409);
  await req("/api/v1/profiles/edit", { cookie: owner.cookie, body: { name: "缺少预期身份" }, status: 400 });
  await req("/api/v1/identity/switch", {
    cookie: owner.cookie, from: "https://example.test", body: { kind: "ACADEMIC" }, status: 403,
  });
  const academic = await selectIdentity(owner.cookie, "ACADEMIC");
  await mutate("profiles/edit", owner.cookie, community, { name: "尝试改成实名" }, 409);
  await selectIdentity(owner.cookie, "COMMUNITY");
  await mutate("profiles/edit", owner.cookie, community, { name: "切回前的过期表单" }, 409);
  assert.equal((await json(`/api/v1/profiles/${community.current.id}`)).name, "原社区昵称");
  assert.equal((await json(`/api/v1/profiles/${outside.current.id}`)).name, "另一账号");
  await req(`/api/v1/profiles/${academic.current.id}`, { status: 404 });
});

test("public page rendering and cached responses cannot carry another identity's session state", async () => {
  const [author, viewer] = await Promise.all([signup(), signup()]);
  const [privateAuthor, academicViewer] = await Promise.all([
    setProfile(author.cookie, "ACADEMIC", "仅署名合成学术身份"), setProfile(viewer.cookie, "ACADEMIC", "合成学术浏览者"),
  ]);
  const [writer, reader] = await Promise.all([
    setProfile(author.cookie, "COMMUNITY", "公开发帖合成身份"), setProfile(viewer.cookie, "COMMUNITY", "合成社区浏览者"),
  ]);
  const { id } = await mutate("posts/save", author.cookie, writer, {
    title: "缓存行为专项验证", topic: "合成验收", kind: "NOTE", body: "验证公开输出和查看者上下文。",
  });
  await mutate("posts/bookmark", viewer.cookie, reader, { id, active: true });
  const otherUser = await signup();
  const outsiders = [viewer, otherUser, author];
  const privateFields = outsiders.flatMap(({ accountId, email, cookie }) => [accountId, email, cookie.slice(cookie.indexOf("=") + 1)]);
  const path = `/posts/${id}`;
  async function check(cookie, isSaved, otherIdentity) {
    const headers = cookie ? { cookie } : {};
    const signals = [...privateFields, privateAuthor.current.id, privateAuthor.current.name, otherIdentity].filter(Boolean);
    const [html, flight, api] = await Promise.all([
      fetch(origin + path, { headers }),
      fetch(origin + path, { headers: { ...headers, RSC: "1" } }),
      fetch(origin + "/api/v1" + path, { headers }),
    ]);
    assert.match(flight.headers.get("content-type"), /text\/x-component/);
    for (const response of [html, flight, api]) {
      assert.equal(response.status, 200);
      assert.match(response.headers.get("cache-control"), /\bno-store\b/);
      const body = await response.text();
      assert.ok(body.includes(writer.current.id));
      for (const signal of signals) assert.equal(body.includes(signal), false, "Private marker must stay outside public response");
      if (response === api) assert.equal(JSON.parse(body).saved, isSaved);
      else assert.equal(body.includes("取消收藏"), isSaved);
    }
  }
  await check(viewer.cookie, true, academicViewer.current.id);
  await check(otherUser.cookie, false, reader.current.id);
  await check(undefined, false, reader.current.id);
  await selectIdentity(viewer.cookie, "ACADEMIC");
  await check(viewer.cookie, false, reader.current.id);
  await selectIdentity(viewer.cookie, "COMMUNITY");
  await check(viewer.cookie, true, academicViewer.current.id);
});
