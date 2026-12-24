import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import sharp from "sharp";
import { asIdentity, json, mutate, origin, req, selectIdentity, setProfile, signup } from "./http.mjs";

test("a profile write quota is shared by both identities and rejects the next write", async () => {
  const { cookie } = await signup();
  const leftInMinute = 60000 - Date.now() % 60000;
  if (leftInMinute < 5000) await delay(leftInMinute + 100);
  const community = await setProfile(cookie, "COMMUNITY", "合成节流测试");
  await Promise.all(Array.from({ length: 3 }, () => mutate("profiles/edit", cookie, community, { name: "合成节流测试" })));
  const academic = await setProfile(cookie, "ACADEMIC", "合成学术测试");
  await Promise.all(Array.from({ length: 3 }, () => mutate("profiles/edit", cookie, academic, { name: "合成学术测试" })));
  const active = await selectIdentity(cookie, "COMMUNITY");
  const blocked = await req("/api/v1/profiles/edit", { cookie, status: 429, body: { ...asIdentity(active), name: "额度后修改" } });
  assert.deepEqual(await blocked.json(), { error: "rate_limited" });
  assert.equal(blocked.headers.get("retry-after"), "60");
  assert.equal((await json(`/api/v1/profiles/${community.current.id}`)).name, "合成节流测试");
});

test("media admission rejects invalid bytes and mismatched types before publishing", async () => {
  const { cookie } = await signup();
  const context = await setProfile(cookie, "COMMUNITY", "上传校验测试");
  const png = await sharp({ create: { width: 6, height: 6, channels: 3, background: "#3144af" } }).png().toBuffer();
  const title = "不应保存的附件校验测试";
  const submit = async (bytes, mime) => {
    const form = new FormData();
    for (const [key, value] of Object.entries({
      ...asIdentity(context), title, body: "用于格式校验。", topic: "上传", kind: "NOTE",
    })) form.set(key, String(value));
    form.set("image", new Blob([bytes], { type: mime }), "sample");
    const response = await fetch(`${origin}/api/v1/posts/save`, { method: "POST", headers: { cookie, origin }, body: form });
    assert.equal(response.status, 400);
  };
  await submit("non-image test data", "image/png");
  await submit(png, "image/jpeg");
  const search = await json(`/api/v1/search?q=${encodeURIComponent(title)}`);
  assert.equal(search.posts.length, 0);
  const escaped = await mutate("posts/save", cookie, context, { title: "保留 <研究标记> 字面文本", topic: "安全", body: "正文标记", kind: "NOTE" });
  const html = await (await req(`/posts/${escaped.id}`)).text();
  assert.ok(html.includes("&lt;研究标记&gt;"));
  assert.ok(!html.includes("<研究标记>"));
});
