import pg from "pg";

const [permission, email] = process.argv.slice(2);
if (!["VERIFY", "MODERATE", "PRIVATE_REVIEW", "SECURITY"].includes(permission) || !email || !process.env.DATABASE_URL) {
  throw new Error("Usage: npm run staff:grant -- VERIFY account@example.test");
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query("BEGIN");
  const found = await client.query('SELECT "id" FROM "Account" WHERE lower("email") = lower($1)', [email]);
  if (found.rowCount !== 1) throw new Error("Account does not exist");
  const accountId = found.rows[0].id;
  await client.query('INSERT INTO "StaffGrant" ("accountId", "permission") VALUES ($1, $2) ON CONFLICT DO NOTHING', [accountId, permission]);
  await client.query('INSERT INTO "AuditLog" ("id", "operatorId", "action", "targetId", "reason") VALUES (gen_random_uuid()::text, NULL, $2, $1, $3)',
    [accountId, "staff.grant." + permission, "Provisioned by database operator"]);
  await client.query("COMMIT");
  console.log("Permission granted");
} finally {
  await client.end();
}
