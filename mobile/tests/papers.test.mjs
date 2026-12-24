import assert from "node:assert/strict";
import { test } from "node:test";
import { grant, json, mutate, req, setProfile, signup, withTestDatabase } from "./http.mjs";
import { seedApprovedClaims } from "./verification-fixtures.mjs";

test("DOI variants and concurrent imports share a durable paper and author records", async () => {
  const [first, second] = await Promise.all([signup(), signup()]);
  const [a, b] = await Promise.all([
    setProfile(first.cookie, "COMMUNITY", "论文库测试一"),
    setProfile(second.cookie, "COMMUNITY", "论文库测试二"),
  ]);
  const [paper, samePaper] = await Promise.all([
    mutate("papers/import", first.cookie, a, { doi: "  DOI:10.55555/ACADEMIC-TEST " }),
    mutate("papers/import", second.cookie, b, { doi: "https://doi.org/10.55555%2Facademic-test?campaign=fixture" }),
  ]);
  assert.equal(paper.id, samePaper.id);
  const detail = await json(`/api/v1/papers/${paper.id}`);
  assert.equal(detail.doi, "10.55555/academic-test");
  assert.equal(detail.source, "Crossref");
  assert.equal(detail.originalUrl, "https://doi.org/10.55555/academic-test");
  assert.equal(detail.journal, "Test Journal");
  assert.equal(detail.publishedOn, "2025-01-23");
  assert.deepEqual(detail.authors.map((author) => author.name), ["Avery Lin", "Morgan Chen", "Absent Contributor"]);
  assert.deepEqual((await json("/api/v1/papers?q=10.55555%2Facademic-test")).map((item) => item.id), [paper.id]);
  assert.deepEqual((await json("/api/v1/papers?q=Avery")).map((item) => item.id).filter((id) => id === paper.id), [paper.id]);
  await mutate("papers/import", first.cookie, a, { doi: "https://example.test/10.55555/academic-test" }, 400);
  assert.deepEqual(await mutate("papers/import", first.cookie, a, { doi: "10.55555/source-down" }, 503), { error: "source_unavailable" });
  assert.equal((await json(`/api/v1/papers/${paper.id}`)).id, paper.id);

  const { id } = await mutate("posts/save", first.cookie, a, {
    title: "关联同一篇论文的测试", body: "论文链接复用公开题录。", topic: "文献分析", kind: "PAPER", doi: "10.55555/ACADEMIC-TEST",
  });
  assert.equal((await json(`/api/v1/posts/${id}`)).post.paper.id, paper.id);
  assert.ok((await (await req(`/papers/${paper.id}`)).text()).includes(detail.title));
});

test("metadata requests have a deadline even when an earlier DOI stalls", { timeout: 15000 }, async () => {
  const user = await signup();
  const context = await setProfile(user.cookie, "COMMUNITY", "题录超时验证");
  const started = performance.now();
  const imports = ["a", "b"].map((suffix) => mutate("papers/import", user.cookie, context, { doi: `10.55555/source-stall-${suffix}` }, 503));
  assert.deepEqual(await Promise.all(imports), [{ error: "source_unavailable" }, { error: "source_unavailable" }]);
  assert.ok(performance.now() - started < 10500, "Queue time must count towards the upstream deadline");
  await withTestDatabase(async (client) => {
    assert.equal((await client.query(`SELECT 1 FROM "Paper" WHERE "doi" LIKE '10.55555/source-stall-%'`)).rowCount, 0);
  });
  const recovered = await mutate("papers/import", user.cookie, context, { doi: "10.55555/academic-test-recovery" });
  assert.equal((await json(`/api/v1/papers/${recovered.id}`)).doi, "10.55555/academic-test-recovery");
});

test("academic publication pages list all and only currently verified claims", async () => {
  const [academic, reviewer] = await Promise.all([signup(), signup()]);
  const [a, r] = await Promise.all([
    setProfile(academic.cookie, "ACADEMIC", "合成成果列表"),
    setProfile(reviewer.cookie, "COMMUNITY", "成果核验员"),
  ]);
  await grant(reviewer, "VERIFY");
  const { rows } = await seedApprovedClaims(a.current.id, 54);
  const excluded = rows.slice(0, 3);
  await withTestDatabase(async (client) => {
    for (const [index, state] of ["PENDING", "REJECTED", "REVOKED"].entries()) {
      await client.query('UPDATE "PaperClaim" SET "status" = $1 WHERE "id" = $2', [state, excluded[index].id]);
    }
  });
  const path = `/api/v1/profiles/${a.current.id}/papers`;
  const first = await req(path);
  assert.equal(first.headers.get("link"), `<${path}?page=2>; rel="next"`);
  const firstItems = await first.json();
  assert.equal(firstItems.length, 50);
  assert.deepEqual(await json(`${path}?page=-123`), firstItems);
  const second = await req(`${path}?page=2`);
  assert.equal(second.headers.get("link"), null);
  const secondItems = await second.json();
  assert.equal(secondItems.length, 1);
  const visible = [...firstItems, ...secondItems];
  assert.deepEqual(new Set(visible.map((paper) => paper.id)), new Set(rows.slice(3).map((row) => row.paperId)));
  assert.ok(!JSON.stringify(visible).includes("合成历史核验材料"));
  const last = rows.find((row) => row.paperId === secondItems[0].id);
  await mutate("staff/claims/decide", reviewer.cookie, r, { id: last.id, status: "REVOKED", reason: "复核后撤销合成成果" });
  assert.deepEqual(await json(`${path}?page=2`), []);
  assert.equal((await req(path)).headers.get("link"), null);
  assert.deepEqual(await json(`/api/v1/profiles/${r.current.id}/papers?page=2`), []);
});

test("the paper library pages title and author matches while exact DOI stays singular", async () => {
  const { rows } = await withTestDatabase((client) => client.query(
    `WITH imported AS (
      INSERT INTO "Paper" ("id", "doi", "source", "sourceId", "title", "acquiredAt")
      SELECT gen_random_uuid()::text, '10.55555/catalog-page-' || n, 'catalog-fixture', 'library-' || n,
        '论文库续页题录 ' || n, now() - n * interval '1 second' FROM generate_series(1, 22) AS items(n)
      RETURNING "id", "doi", "title", "acquiredAt"
    ), authors AS (
      INSERT INTO "PaperAuthor" ("id", "paperId", "position", "name")
      SELECT gen_random_uuid()::text, "id", 1, 'Catalog Page Researcher' FROM imported
    )
    SELECT "id", "doi", "title" FROM imported ORDER BY "acquiredAt" DESC`,
  ));
  const path = "/api/v1/papers";
  for (const query of ["論文庫續頁題錄", "Catalog Page Researcher"]) {
    const q = `q=${encodeURIComponent(query)}`;
    const first = await req(`${path}?${q}`);
    const next = new URL(first.headers.get("link")?.split(/[<>]/)[1] ?? "/", "http://127.0.0.1");
    assert.equal(next.pathname, path);
    assert.equal(next.searchParams.get("q"), query);
    assert.equal(next.searchParams.get("page"), "2");
    assert.deepEqual((await first.json()).map(({ id }) => id), rows.slice(0, 20).map(({ id }) => id));
    const second = await req(next.pathname + next.search);
    assert.equal(second.headers.get("link"), null);
    assert.deepEqual((await second.json()).map(({ id }) => id), rows.slice(20).map(({ id }) => id));
  }
  const doi = await req(`${path}?q=${encodeURIComponent(rows.at(-1).doi)}&page=2`);
  assert.equal(doi.headers.get("link"), null);
  assert.deepEqual((await doi.json()).map(({ id }) => id), [rows.at(-1).id]);
});
