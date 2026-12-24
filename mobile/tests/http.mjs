import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import pg from "pg";

export const origin = process.env.TEST_APP_URL ?? "http://127.0.0.1:3100";
const url = new URL(origin);
assert.ok(url.protocol === "http:" && url.hostname === "127.0.0.1" && url.port !== "3000", "Use an isolated loopback test server");

export async function req(path, { method, cookie, body, status = 200, from = origin } = {}) {
  const res = await fetch(`${origin}${path}`, {
    method: method ?? (body ? "POST" : "GET"),
    headers: { origin: from, ...(body && { "Content-Type": "application/json" }), ...(cookie && { cookie }) },
    body: body && JSON.stringify(body),
    redirect: "manual",
  });
  assert.equal(res.status, status, res.status === status ? path : `${path} ${(await res.clone().text()).slice(0, 220)}`);
  return res;
}

export async function json(path, options) {
  return (await req(path, options)).json();
}

export function getContext(cookie) {
  return json("/api/v1/identity", { cookie });
}

export async function signup() {
  const email = `user-${randomUUID()}@example.test`;
  const password = `test-${randomUUID()}`;
  const res = await req("/api/auth/sign-up/email", { body: { email, password, name: "合成测试账号" } });
  assert.deepEqual(await res.json(), { signedIn: true });
  const cookie = res.headers.getSetCookie()[0]?.split(";")[0];
  assert.ok(cookie);
  const accountId = await withTestDatabase(async (client) => {
    const { rows } = await client.query('SELECT "id" FROM "Account" WHERE "email" = $1', [email]);
    assert.equal(rows.length, 1);
    return rows[0].id;
  });
  return { email, password, cookie, accountId };
}

export function asIdentity(context) {
  return { expectedIdentity: context.current.id, expectedRevision: context.revision };
}

export async function mutate(command, cookie, ctx, body, status = 200) {
  return json(`/api/v1/${command}`, { cookie, body: { ...asIdentity(ctx), ...body }, status });
}

export async function selectIdentity(cookie, kind) {
  const context = await getContext(cookie);
  if (context.current.kind !== kind) await mutate("identity/switch", cookie, context, { kind });
  return getContext(cookie);
}

export async function setProfile(cookie, kind, name) {
  const context = await selectIdentity(cookie, kind);
  await mutate("profiles/edit", cookie, context, { name, bio: "合成测试资料" });
  return getContext(cookie);
}

export async function withTestDatabase(run) {
  const database = new URL(process.env.DATABASE_URL);
  assert.equal(database.hostname, "127.0.0.1");
  assert.equal(database.pathname, "/academic_test");
  const client = new pg.Client({ connectionString: database.href });
  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end();
  }
}

export function grant(user, permission) {
  return withTestDatabase((client) => client.query(
    'INSERT INTO "StaffGrant" ("accountId", "permission") VALUES ($1, $2) ON CONFLICT DO NOTHING', [user.accountId, permission],
  ));
}
