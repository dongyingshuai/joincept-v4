import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { test } from "node:test";

import { asIdentity, getContext, origin, req, withTestDatabase } from "./http.mjs";

const email = `auth-${randomUUID()}@example.test`;
const password = `test-${randomUUID()}`;

async function auth(path, body, cookie) {
  return fetch(`${origin}/api/auth/${path}`, {
    method: body ? "POST" : "GET",
    headers: { origin, ...(body && { "Content-Type": "application/json" }), ...(cookie && { cookie }) },
    body: body && JSON.stringify(body),
  });
}

test("real PostgreSQL health, registration, sign-in and revocation", async () => {
  const health = await fetch(`${origin}/api/health`);
  assert.deepEqual(await health.json(), { status: "ok" });
  const signup = await auth("sign-up/email", { email, password, name: "账号测试" });
  assert.equal(signup.status, 200);
  assert.deepEqual(await signup.json(), { signedIn: true });
  const bad = await auth("sign-in/email", { email, password: "invalid-password-123" });
  assert.equal(bad.status, 401);
  const signedIn = await auth("sign-in/email", { email, password });
  assert.equal(signedIn.status, 200);
  assert.deepEqual(await signedIn.json(), { ok: true });
  const header = signedIn.headers.getSetCookie()[0];
  assert.match(header, /HttpOnly/i);
  const cookie = header.split(";")[0];
  assert.ok(cookie);
  const session = await auth("get-session", undefined, cookie);
  assert.equal(session.headers.get("cache-control"), "private, no-store");
  const readback = await session.json();
  assert.deepEqual(readback.user, { email, emailVerified: false });
  assert.deepEqual(Object.keys(readback.session), ["expiresAt"]);
  const signOut = await auth("sign-out", {}, cookie);
  assert.equal(signOut.status, 200);
  assert.equal(await (await auth("get-session", undefined, cookie)).json(), null);
});

test("auth and locale accept only supported same-origin request bodies", async () => {
  await req("/api/auth/sign-up/email", { from: "https://different.example.test", body: { email, password }, status: 403 });
  await req("/api/auth/sign-in/email", { body: { email, password: "a".repeat(16400) }, status: 413 });
  await req("/api/auth/nonexistent", { status: 404 });
  await req("/api/auth/list-sessions", { status: 404 });
  await req("/api/language", { body: { language: "x".repeat(1030) }, status: 413 });
  const counts = await withTestDatabase((client) => client.query('SELECT count(*) AS count FROM "AuthRateLimit"'));
  assert.ok(Number(counts.rows[0].count) > 0);
});

test("parallel registration produces one account and expired sessions cannot write", async () => {
  const email = `duplicate-${randomUUID()}@example.test`;
  const attempt = () => auth("sign-up/email", { email, password, name: "并发注册测试" });
  const responses = await Promise.all([attempt(), attempt()]);
  assert.equal(responses.filter((response) => response.status === 200).length, 1);
  assert.ok(responses.every((response) => response.status < 500));
  const cookie = responses.find((response) => response.ok).headers.getSetCookie()[0].split(";")[0];
  const context = await getContext(cookie);
  await withTestDatabase(async (client) => {
    const { rows } = await client.query(
      'SELECT a."id", count(i."id") AS "slots" FROM "Account" a JOIN "Identity" i ON i."accountId" = a."id" WHERE a."email" = $1 GROUP BY a."id"', [email],
    );
    assert.equal(rows.length, 1);
    assert.equal(Number(rows[0].slots), 2);
    await client.query(`UPDATE "Session" SET "expiresAt" = (statement_timestamp() AT TIME ZONE 'UTC') - interval '1 minute' WHERE "userId" = $1`, [rows[0].id]);
  });
  await req("/api/v1/profiles/edit", { cookie, status: 401, body: { ...asIdentity(context), name: "过期会话提交" } });
});
