import { localStorageEnv } from "./local-storage.mjs";
import { resolve } from "node:path";
import { existsSync } from "node:fs";
import EmbeddedPostgres from "embedded-postgres";

const url = new URL(process.env.DATABASE_URL);
if (!["127.0.0.1", "localhost"].includes(url.hostname) || !url.port || !url.password) {
  throw new Error("db:local expects a loopback DATABASE_URL with a port and a local password");
}

const databaseDir = resolve(process.env.LOCAL_PG_DIR ?? ".local/postgres");
const pg = new EmbeddedPostgres({
  databaseDir,
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  port: Number(url.port),
  persistent: true,
  authMethod: "scram-sha-256",
  postgresFlags: ["-c", "listen_addresses=127.0.0.1", "-c", "unix_socket_directories=" + localStorageEnv.TMPDIR],
});

const name = decodeURIComponent(url.pathname.slice(1));
if (!/^[a-z][a-z0-9_]{0,62}$/.test(name)) throw new Error("Use a lowercase PostgreSQL database name");
if (!existsSync(resolve(databaseDir, "PG_VERSION"))) await pg.initialise();
await pg.start();
const client = pg.getPgClient();
await client.connect();
try {
  const result = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
  if (!result.rowCount) await pg.createDatabase(name);
} finally {
  await client.end();
}
console.log(`PostgreSQL started on 127.0.0.1:${url.port}`);
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.once(signal, () => void pg.stop().catch(() => { process.exitCode = 1; }));
}
