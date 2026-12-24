import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import pg from "pg";

test("account and both identity slots roll back atomically in PostgreSQL", async () => {
  const url = new URL(process.env.DATABASE_URL);
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.pathname, "/academic_test");
  const id = randomUUID();
  const client = new pg.Client({ connectionString: url.href });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query('INSERT INTO "Account" ("id", "name", "email", "updatedAt") VALUES ($1, $2, $3, now())', [id, "合成回滚账号", id + "@example.test"]);
    const slots = await client.query('SELECT "kind" FROM "Identity" WHERE "accountId" = $1', [id]);
    assert.deepEqual(slots.rows.map((row) => row.kind).sort(), ["ACADEMIC", "COMMUNITY"]);
    await client.query("ROLLBACK");
    assert.equal((await client.query('SELECT "id" FROM "Account" WHERE "id" = $1', [id])).rowCount, 0);
    assert.equal((await client.query('SELECT "id" FROM "Identity" WHERE "accountId" = $1', [id])).rowCount, 0);
  } finally {
    await client.end();
  }
});
