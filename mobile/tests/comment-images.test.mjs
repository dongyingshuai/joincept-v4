import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import sharp from "sharp";
import { asIdentity, json, mutate, origin, req, setProfile, signup } from "./http.mjs";

test("comment images follow the parent visibility and cannot change on retry", async () => {
  const { cookie } = await signup();
  const ctx = await setProfile(cookie, "COMMUNITY", "图文讨论测试");
  const post = await mutate("posts/save", cookie, ctx, { title: "样方观测", topic: "观测", kind: "NOTE", body: "同期采样" });
  const paper = await mutate("papers/import", cookie, ctx, { doi: "10.55555/academic-test-design" });
  for (const [kind, id, body] of [["posts", post.id, "👍"], ["papers", paper.id, "A ↔ B"]]) {
    const key = randomUUID();
    const form = new FormData();
    for (const [field,value] of Object.entries({ ...asIdentity(ctx), id, body, requestKey: key, category: "METHOD" })) {
      form.set(field, String(value));
    }
    const bytes = await sharp({ create: { width: 8, height: 6, channels: 3, background: "#526078" } }).png().toBuffer();
    form.set("image", new Blob([bytes], { type: "image/png" }), "plot.png");
    const send = () => fetch(origin + "/api/v1/" + kind + "/comment", { method: "POST", headers: { cookie, origin }, body: form });
    const created = await send();
    assert.equal(created.status, 200);
    const comment = await created.json();
    assert.deepEqual(await (await send()).json(), comment);
    form.delete("image");
    assert.equal((await send()).status, 409);

    const items = kind === "posts" ? (await json("/api/v1/posts/" + id)).comments : await json("/api/v1/papers/" + id + "/discussion");
    const image = items.find(item => item.id === comment.id).image;
    assert.equal((await req("/api/v1/media/" + image.id)).headers.get("content-type"), "image/webp");
    await mutate(kind === "papers" ? "papers/withdraw-comment" : "posts/comments/withdraw", cookie, ctx, { id: comment.id });
    await req("/api/v1/media/" + image.id, { status: 404 });
  }
  await mutate("papers/comment", cookie, ctx, { id: paper.id, body: "👍", requestKey: randomUUID(), category: "METHOD" }, 400);
});
