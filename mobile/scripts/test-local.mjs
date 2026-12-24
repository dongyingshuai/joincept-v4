import { localStorageEnv } from "./local-storage.mjs";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomBytes, randomUUID } from "node:crypto";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { createServer as httpServer } from "node:http";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { setTimeout } from "node:timers/promises";
import EmbeddedPostgres from "embedded-postgres";

async function freePort() {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

function child(command, args, env, stdio = "inherit") {
  return spawn(command, args, { env, stdio });
}

async function run(command, args, env) {
  const [code] = await once(child(command, args, env), "exit");
  if (code !== 0) throw new Error(`${command} ${args[0]} exited with status ${code}`);
}

const testDir = await mkdtemp(join(tmpdir(), "academic-platform-test-"));
const databaseDir = join(testDir, "database");
const databasePort = await freePort();
const appPort = await freePort();
const password = randomBytes(24).toString("hex");
const appOrigin = `http://127.0.0.1:${appPort}`;
const metadata = httpServer((request, response) => {
  const path = new URL(request.url, "http://127.0.0.1").pathname;
  const doi = decodeURIComponent(path.replace(/^\/works\//, ""));
  if (doi === "10.55555/source-down") {
    response.writeHead(429, { "Retry-After": "30" }).end();
    return;
  }
  if (/^10\.55555\/source-stall-[ab]$/.test(doi)) return;
  if (!/^10\.55555\/academic-test(?:-related|-discussion|-recovery|-design)?$/.test(doi)) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ message: {
    DOI: doi, title: [doi.endsWith("-design") ? "Measuring Seasonal Change in Urban Green Space" : doi.endsWith("-related") ? "Related Academic Fixture" : "Research Reproducibility Fixture"],
    "container-title": ["Test Journal"], published: { "date-parts": [[2025, 1, 23]] },
    author: doi.endsWith("-design") ? [{ name: "梁清禾" }, { name: "Iris Chen" }] : [{ given: "Avery", family: "Lin" }, { given: "Morgan", family: "Chen" }, { name: "Absent Contributor" }, ...(doi.endsWith("-discussion") ? [{ name: "Pending Contributor" }, { name: "Unregistered Contributor" }] : [])],
  } }));
}).listen(0, "127.0.0.1");
await once(metadata, "listening");
const env = {
  ...process.env,
  DATABASE_URL: `postgresql://academic_test:${password}@127.0.0.1:${databasePort}/academic_test`,
  APP_URL: appOrigin,
  TEST_APP_URL: appOrigin,
  ACADEMIC_LOCAL_TEST: "1",
  ACADEMIC_SITE_NAME: "",
  ACADEMIC_CROSSREF_TEST_URL: `http://127.0.0.1:${metadata.address().port}`,
  BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
  SMTP_URL: "",
  MAIL_FROM: "",
  NEXT_TELEMETRY_DISABLED: "1",
};
const postgres = (databaseDir) => new EmbeddedPostgres({
  databaseDir, user: "academic_test", password, port: databasePort, persistent: true,
  authMethod: "scram-sha-256", postgresFlags: ["-c", "listen_addresses=127.0.0.1", "-c", "unix_socket_directories=" + localStorageEnv.TMPDIR],
  onLog: () => {},
});
let pg = postgres(databaseDir);
let app;
let appErrors = "";
let databaseStarted = false;
async function stopApp() {
  if (app && app.exitCode === null && !app.signalCode) {
    app.kill("SIGTERM");
    await once(app, "exit");
  }
}

async function restartApp(overrides = {}) {
  await stopApp();
  appErrors = "";
  app = child(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(appPort)],
    { ...env, ...overrides }, ["inherit", "inherit", "pipe"]);
  app.stderr.setEncoding("utf8");
  app.stderr.on("data", (chunk) => {
    appErrors = (appErrors + chunk).slice(-32_768);
    process.stderr.write(chunk);
  });
  let healthy = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (app.exitCode !== null) throw new Error("Test web server exited");
    try {
      healthy = (await fetch(`${appOrigin}/api/health`, { signal: AbortSignal.timeout(1200) })).ok;
    } catch {
      // The listener is still starting.
    }
    if (healthy) break;
    await setTimeout(250);
  }
  if (!healthy) throw new Error("Test web server health check timed out");
}

async function restoreDatabase(interruptedWork) {
  await stopApp();
  await interruptedWork();
  await pg.stop();
  databaseStarted = false;
  const restoreDirectory = join(testDir, "restored");
  await cp(databaseDir, restoreDirectory, { recursive: true });
  pg = postgres(restoreDirectory);
  await pg.start();
  databaseStarted = true;
  await restartApp();
}

try {
  await pg.initialise();
  await pg.start();
  databaseStarted = true;
  await pg.createDatabase("academic_test");
  if (process.argv.includes("--resilience")) {
    await restartApp();
    const pending = await fetch(`${appOrigin}/api/ready`);
    assert.equal(pending.status, 503);
    assert.deepEqual(await pending.json(), { status: "unavailable" });
    const resourceId = randomUUID();
    const privateMarker = `synthetic-${randomUUID()}@example.test`;
    const unavailable = await fetch(`${appOrigin}/api/v1/papers/${resourceId}?probe=${encodeURIComponent(privateMarker)}`);
    assert.equal(unavailable.status, 500);
    assert.deepEqual(await unavailable.json(), { error: "unavailable" });
    const requestId = unavailable.headers.get("x-request-id");
    assert.match(requestId, /^[\da-f-]{36}$/);
    for (let attempt = 0; attempt < 20 && !appErrors.includes(requestId); attempt++) await setTimeout(50);
    const diagnostic = appErrors.split("\n").find((line) => line.includes(requestId));
    assert.ok(diagnostic, "The internal error must have a matching log entry");
    const { code, ...event } = JSON.parse(diagnostic);
    assert.deepEqual(event, { event: "request_failed", requestId });
    if (code !== undefined) assert.match(code, /^[A-Z0-9_]{1,12}$/);
    for (const marker of [privateMarker, encodeURIComponent(privateMarker), resourceId]) assert.ok(!appErrors.includes(marker));
    console.log("Unexpected API errors correlate by request ID and omit private request markers.");
    await stopApp();
  }
  await run("npm", ["run", "db:migrate"], env);
  await restartApp();
  const ready = await fetch(`${appOrigin}/api/ready`);
  assert.equal(ready.status, 200);
  assert.deepEqual(await ready.json(), { status: "ready" });
  if (process.argv.includes("--browser")) {
    await run(process.execPath, ["--test", "tests/browser.e2e.mjs"], env);
  } else if (process.argv.includes("--capacity")) {
    await run(process.execPath, ["scripts/test-capacity.mjs"], env);
  } else if (process.argv.includes("--resilience")) {
    const { verifyNotificationUpgrades, verifyResilience } = await import("./test-resilience.mjs");
    await pg.createDatabase("academic_upgrade");
    const upgradeDatabase = new URL(env.DATABASE_URL);
    upgradeDatabase.pathname = "/academic_upgrade";
    await verifyNotificationUpgrades(upgradeDatabase.href);
    await verifyResilience({ env, restoreDatabase, restartApp });
  } else {
    await run("npm", ["test"], env);
  }
} finally {
  await stopApp();
  metadata.close();
  if (databaseStarted) await pg.stop();
  await rm(testDir, { recursive: true, force: true });
}
