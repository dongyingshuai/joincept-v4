import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { grant, json, mutate, origin, selectIdentity, setProfile, signup, withTestDatabase } from "./http.mjs";
import { seedApprovedClaims } from "./verification-fixtures.mjs";

const macChrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const executablePath = process.env.ACADEMIC_BROWSER_BIN || (existsSync(macChrome) ? macChrome : undefined);
const qaDir = process.env.ACADEMIC_QA_DIR;
const desktopSize = { width: 1440, height: 920 };
const mobileSize = { width: 390, height: 844 };
const email = `browser-${randomUUID()}@example.test`;
const password = `test-${randomUUID()}`;

async function goto(page, path) {
  const res = await page.goto(origin + path, { waitUntil: "domcontentloaded" });
  assert.equal(res?.status(), 200, path);
}

async function setBrowserSession(context, cookie) {
  const separator = cookie.indexOf("=");
  await context.addCookies([{ name: cookie.slice(0, separator), value: cookie.slice(separator + 1), url: origin }]);
}

async function desktopSession(browser, cookie) {
  const context = await browser.newContext({ viewport: desktopSize });
  await setBrowserSession(context, cookie);
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  return page;
}

function monitor(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.name));
  page.on("console", (item) => {
    if (item.type() === "error" && !item.text().includes("Failed to load resource")) errors.push(item.text().slice(0, 140));
  });
  return errors;
}

async function save(page, name) {
  if (!qaDir) return;
  await mkdir(qaDir, { recursive: true });
  await page.screenshot({ path: join(qaDir, name) });
}

async function checkLayout(page) {
  const sizes = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, viewport: window.innerWidth }));
  assert.ok(sizes.content <= sizes.viewport + 1, `Unexpected horizontal overflow ${JSON.stringify(sizes)}`);
  assert.equal(await page.locator("nextjs-portal").count(), 0);
  assert.ok((await page.locator("main").innerText()).trim());
}

test("desktop and mobile browser workflows use the real app and database", { timeout: 60000 }, async () => {
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const desktopContext = await browser.newContext({ viewport: desktopSize });
    const desktop = await desktopContext.newPage();
    desktop.setDefaultTimeout(9000);
    const desktopErrors = monitor(desktop);
    await goto(desktop, "/register");
    assert.equal(await desktop.title(), "众音");
    await desktop.getByLabel("邮箱地址").fill(email);
    await desktop.getByLabel("密码", { exact: true }).fill(password);
    await desktop.getByRole("button", { name: "注册账号", exact: true }).click();
    await desktop.waitForURL(origin + "/");
    await desktop.getByRole("link", { name: "设置公开资料", exact: true }).click();
    await desktop.getByLabel("社区昵称").fill("复现笔记");
    await desktop.getByLabel("简介", { exact: true }).fill("本地合成账号，用于验收科研动态和讨论。");
    const image = await sharp({ create: { width: 48, height: 48, channels: 3, background: "#4962bf" } }).png().toBuffer();
    await desktop.getByLabel("公开头像").setInputFiles({ name: "test-avatar.png", mimeType: "image/png", buffer: image });
    await desktop.getByRole("button", { name: "保存公开资料" }).click();
    await desktop.getByText("已保存", { exact: true }).waitFor();
    const profileHref = await desktop.getByRole("link", { name: "查看当前公开主页" }).getAttribute("href");
    assert.ok(profileHref);
    await goto(desktop, profileHref);
    assert.equal(await desktop.locator(".profile-heading img").count(), 1);
    await save(desktop, "academic-community-profile-desktop.png");

    await goto(desktop, "/posts/new");
    await desktop.getByLabel("类型", { exact: true }).selectOption("QUESTION");
    await desktop.getByLabel("学科或话题").fill("研究方法");
    await desktop.getByLabel("标题").fill("怎样记录可复现的实验流程？");
    await desktop.getByLabel("正文").fill("我在整理分析步骤、依赖版本和原始参数。你们如何记录复现实验中的变更？");
    const doi = desktop.getByLabel("关联论文 DOI");
    await doi.fill("10.55555/not-imported");
    await desktop.getByRole("button", { name: "发布", exact: true }).click();
    await desktop.getByText("请先在论文库导入对应的 DOI。", { exact: true }).waitFor();
    assert.equal(await desktop.getByLabel("标题").inputValue(), "怎样记录可复现的实验流程？");
    assert.equal(await doi.inputValue(), "10.55555/not-imported");
    await doi.clear();
    await desktop.getByRole("button", { name: "发布", exact: true }).click();
    await desktop.waitForURL(new RegExp("/posts/[0-9a-f-]+"));
    await desktop.getByRole("heading", { name: "怎样记录可复现的实验流程？" }).waitFor();
    await desktop.getByLabel("发表评论").fill("记录软件版本和随机种子。");
    await desktop.getByRole("button", { name: "发布评论", exact: true }).click();
    await desktop.waitForURL(/#comment-/);
    const communityComment = desktop.locator(".thread-list p.body-copy");
    await communityComment.filter({ hasText: "记录软件版本和随机种子。" }).waitFor();
    await desktop.getByText("编辑或删除", { exact: true }).click();
    await desktop.getByLabel("修改评论").fill("记录软件版本、输入和随机种子。");
    await desktop.getByRole("button", { name: "保存修改", exact: true }).click();
    await communityComment.filter({ hasText: "记录软件版本、输入和随机种子。" }).waitFor();
    await desktop.getByText("编辑或删除", { exact: true }).click();
    await desktop.getByRole("button", { name: "删除评论", exact: true }).click();
    await communityComment.waitFor({ state: "detached" });
    await desktop.getByRole("button", { name: "标记已解决", exact: true }).click();
    await desktop.getByText("提问者标记已解决", { exact: true }).waitFor();
    await desktop.getByRole("button", { name: "收藏", exact: true }).click();
    await desktop.getByRole("button", { name: "取消收藏", exact: true }).waitFor();
    await goto(desktop, "/");
    await desktop.getByRole("link", { name: "怎样记录可复现的实验流程？" }).waitFor();
    await checkLayout(desktop);
    await save(desktop, "academic-feed-desktop.png");
    await desktop.getByLabel("全站搜索", { exact: true }).fill("研究方法");
    await desktop.getByLabel("全站搜索", { exact: true }).press("Enter");
    await desktop.waitForURL(/\/search\?q=/);
    await desktop.getByRole("link", { name: "怎样记录可复现的实验流程？" }).first().waitFor();

    await goto(desktop, "/papers");
    await desktop.getByText("从 Crossref 导入 DOI", { exact: true }).click();
    await desktop.getByLabel("DOI", { exact: true }).fill("10.55555/academic-test");
    await desktop.getByRole("button", { name: "查找并导入" }).click();
    await desktop.waitForURL(new RegExp("/papers/[0-9a-f-]+"));
    const paperPath = new URL(desktop.url()).pathname;
    await desktop.getByRole("heading", { name: "Research Reproducibility Fixture" }).waitFor();
    await desktop.getByLabel("图表编号").fill("Fig. 2");
    await desktop.getByLabel("发表评论").fill("图二的对照条件是否与方法段落一致？");
    await desktop.getByRole("button", { name: "发布评论", exact: true }).click();
    await desktop.waitForURL(/#comment-/);
    await desktop.getByText("图二的对照条件是否与方法段落一致？", { exact: true }).waitFor();
    await checkLayout(desktop);
    await desktop.evaluate(() => window.scrollTo(0, 0));
    await save(desktop, "academic-paper-desktop.png");

    await goto(desktop, "/search");
    await desktop.getByRole("searchbox", { name: "搜索关键词" }).fill("Avery");
    const suggested = desktop.getByRole("navigation", { name: "搜索建议" }).getByRole("link", { name: /Research Reproducibility Fixture/ });
    await suggested.waitFor();
    assert.equal(await suggested.getAttribute("href"), paperPath);
    await suggested.focus();
    await desktop.keyboard.press("Enter");
    await desktop.waitForURL(origin + paperPath);

    await goto(desktop, "/settings/identities");
    await desktop.getByRole("button", { name: "切换至学术身份" }).click();
    await desktop.getByLabel("真实姓名").fill("林可文");
    await desktop.getByLabel("机构", { exact: true }).fill("本地验证研究院");
    await desktop.getByLabel("研究方向", { exact: true }).fill("统计方法与科研复现");
    await desktop.getByRole("button", { name: "保存公开资料" }).click();
    await desktop.getByText("已保存", { exact: true }).waitFor();
    const academicHref = await desktop.getByRole("link", { name: "查看当前公开主页" }).getAttribute("href");
    assert.ok(academicHref && academicHref !== profileHref);
    await goto(desktop, academicHref);
    await desktop.getByRole("heading", { name: "林可文" }).waitFor();
    await desktop.getByText("本地验证研究院", { exact: true }).waitFor();
    assert.ok(!(await desktop.locator("main").innerText()).includes("怎样记录可复现的实验流程？"));
    await checkLayout(desktop);
    await save(desktop, "academic-profile-desktop.png");

    const mobile = await browser.newPage({ viewport: mobileSize, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    mobile.setDefaultTimeout(9000);
    const mobileErrors = monitor(mobile);
    await goto(mobile, "/login");
    await mobile.getByLabel("邮箱地址").fill(email);
    await mobile.getByLabel("密码", { exact: true }).fill(password);
    await mobile.getByRole("button", { name: "登录", exact: true }).click();
    await mobile.waitForURL(origin + "/");
    await goto(mobile, "/groups");
    await mobile.getByText("创建科研群组", { exact: true }).click();
    await mobile.getByLabel("群组名称").fill("跨校复现研讨组");
    await mobile.getByLabel("研究方向或话题").fill("可复现性");
    await mobile.getByLabel("简介", { exact: true }).fill("每周讨论一篇论文的复现经验。");
    await mobile.getByLabel("加入方式").selectOption("PRIVATE");
    await mobile.getByRole("button", { name: "创建群组", exact: true }).click();
    await mobile.waitForURL(new RegExp("/groups/[0-9a-f-]+"));
    const groupPath = new URL(mobile.url()).pathname;
    await mobile.getByRole("heading", { name: "跨校复现研讨组" }).waitFor();
    await checkLayout(mobile);
    await save(mobile, "academic-group-mobile.png");
    await mobile.getByText("编辑公告", { exact: true }).click();
    await mobile.getByLabel("公告内容").fill("本周从论文图表的复核开始。");
    await mobile.getByRole("button", { name: "保存公告", exact: true }).click();
    await mobile.locator("#announcement p.body-copy").filter({ hasText: "本周从论文图表的复核开始。" }).waitFor();
    await mobile.getByText("发布群组讨论", { exact: true }).click();
    await mobile.getByLabel("标题").fill("移动端群内讨论");
    await mobile.getByLabel("正文").fill("这里是群内交流正文。");
    await mobile.getByRole("button", { name: "发布讨论", exact: true }).click();
    await mobile.getByRole("link", { name: "移动端群内讨论" }).click();
    await mobile.getByRole("heading", { name: "移动端群内讨论" }).waitFor();
    await checkLayout(mobile);

    await goto(mobile, "/settings/identities");
    await mobile.getByRole("button", { name: "切换至学术身份" }).click();
    await mobile.getByLabel("真实姓名").waitFor();
    const denied = await mobile.goto(origin + groupPath);
    assert.equal(denied?.status(), 404);
    await mobile.getByRole("heading", { name: "内容不可访问" }).waitFor();
    await goto(mobile, paperPath);
    await mobile.getByRole("button", { name: "繁體", exact: true }).click();
    await mobile.waitForFunction(() => document.documentElement.lang === "zh-Hant");
    assert.equal(await mobile.title(), "众音");
    await mobile.getByRole("link", { name: "众音", exact: true }).waitFor();
    await mobile.getByRole("heading", { name: "Research Reproducibility Fixture" }).waitFor();
    await checkLayout(mobile);
    await save(mobile, "academic-paper-mobile.png");
    await goto(mobile, "/inbox");
    await mobile.getByRole("heading", { name: /(?:消息|訊息)中心/ }).waitFor();
    await goto(desktop, "/posts/new");
    await desktop.getByLabel("学科或话题").fill("跨标签验证");
    await desktop.getByLabel("标题").fill("保留原有身份草稿");
    await desktop.getByLabel("正文").fill("用于验证旧表单不误发。");
    const switching = await desktopContext.newPage();
    await goto(switching, "/settings/identities");
    await switching.getByRole("button", { name: "切换至社区身份" }).click();
    await switching.getByLabel("社区昵称").waitFor();
    await desktop.getByRole("button", { name: "发布", exact: true }).click();
    await desktop.getByText("当前身份已切换。输入已保留，请确认身份后再提交。", { exact: true }).waitFor();
    assert.equal(await desktop.getByLabel("正文").inputValue(), "用于验证旧表单不误发。");
    await switching.close();

    const nativeContext = await browser.newContext({ javaScriptEnabled: false, storageState: await desktopContext.storageState() });
    const native = await nativeContext.newPage();
    await goto(native, "/posts/new");
    await native.getByLabel("学科或话题").fill("表单回退");
    await native.getByLabel("标题").fill("原生表单的投稿");
    await native.getByLabel("正文").fill("浏览器未启用脚本时，仍可通过原生表单发布。");
    await native.getByRole("button", { name: "发布", exact: true }).click();
    await native.waitForURL(new RegExp("/posts/[0-9a-f-]+"));
    await native.getByRole("heading", { name: "原生表单的投稿" }).waitFor();
    await nativeContext.close();

    assert.deepEqual(desktopErrors, []);
    assert.deepEqual(mobileErrors, []);
  } finally {
    await browser.close();
  }
});

test("the mobile editor publishes each research format under both identities", { timeout: 60000 }, async () => {
  const { cookie } = await signup();
  await setProfile(cookie, "ACADEMIC", "程项目研究员");
  const community = await setProfile(cookie, "COMMUNITY", "分类复现笔记");
  const doi = "10.55555/academic-test";
  const paper = await mutate("papers/import", cookie, community, { doi });
  const image = await sharp({ create: { width: 40, height: 32, channels: 3, background: "#3f597a" } }).png().toBuffer();
  const topic = "发布分类验收";
  const types = [
    ["NOTE", "科研分享"], ["METHOD", "技术经验"], ["READING", "文献笔记"], ["QUESTION", "学术提问"], ["PAPER", "论文相关"],
  ];
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const context = await browser.newContext({ viewport: mobileSize, isMobile: true, hasTouch: true });
    await setBrowserSession(context, cookie);
    const page = await context.newPage();
    const errors = monitor(page);
    page.setDefaultTimeout(9000);
    const published = [];
    for (const kind of ["COMMUNITY", "ACADEMIC"]) {
      const identity = await selectIdentity(cookie, kind);
      for (const [type, label] of types) {
        await goto(page, "/posts/new");
        const title = `${identity.current.name}的${label}`;
        await page.getByRole("heading", { name: "发布动态" }).waitFor();
        await page.getByLabel("类型", { exact: true }).selectOption(type);
        await page.getByLabel("学科或话题").fill(topic);
        await page.getByLabel("标题").fill(title);
        await page.getByLabel("正文").fill("用于核对公开分类、作者身份和详情入口。");
        if (type === "PAPER") await page.getByLabel("关联论文 DOI").fill(doi);
        if (type === "NOTE") await page.getByLabel("图片（选填，最多 5 MB）").setInputFiles({ name: "fixture.png", mimeType: "image/png", buffer: image });
        await page.getByRole("button", { name: "发布", exact: true }).click();
        const article = page.locator("article.panel");
        await article.getByRole("heading", { name: title, exact: true }).waitFor();
        await article.getByText(label, { exact: true }).waitFor();
        assert.equal(await article.getByRole("link", { name: identity.current.name, exact: true }).getAttribute("href"), `/profiles/${identity.current.id}`);
        if (type === "NOTE") {
          const attachment = article.getByRole("img", { name: "帖文附件图片" });
          await attachment.waitFor();
          const response = await page.request.get(new URL(await attachment.getAttribute("src"), origin).href);
          assert.equal(response.headers()["content-type"], "image/webp");
        }
        if (type === "PAPER") assert.equal(await article.getByRole("link", { name: /关联论文/ }).getAttribute("href"), `/papers/${paper.id}`);
        published.push({ title, path: new URL(page.url()).pathname });
      }
    }
    await goto(page, `/?topic=${encodeURIComponent(topic)}`);
    for (const { title } of published) await page.getByRole("link", { name: title, exact: true }).waitFor();
    await page.getByRole("navigation", { name: "信息流" }).getByRole("link", { name: "最新", exact: true }).click();
    await page.waitForURL(/[?&]tab=latest/);
    assert.deepEqual(await page.locator(".post-preview h2").allTextContents(), published.map(({ title }) => title).reverse());
    const last = published.at(-1);
    await goto(page, last.path);
    await page.getByRole("link", { name: "编辑", exact: true }).click();
    assert.equal(await page.getByLabel("关联论文 DOI").inputValue(), doi);
    await page.getByLabel("标题").fill("更新后的论文相关动态");
    await page.getByRole("button", { name: "保存修改", exact: true }).click();
    await page.getByRole("heading", { name: "更新后的论文相关动态" }).waitFor();
    await page.getByText("删除动态", { exact: true }).click();
    await page.getByRole("button", { name: "确认删除", exact: true }).click();
    await page.waitForURL(origin + "/?notice=saved");
    assert.equal((await page.goto(origin + last.path))?.status(), 404);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test("the browser takes a report through moderation and independent appeal", { timeout: 60000 }, async () => {
  const [author, reporter, moderator, reviewer] = await Promise.all(Array.from({ length: 4 }, () => signup()));
  const [owner] = await Promise.all([author, reporter, moderator, reviewer].map(({ cookie }, i) => setProfile(cookie, "COMMUNITY", `治理验收测试身份${i}`)));
  await Promise.all([grant(moderator, "MODERATE"), grant(reviewer, "MODERATE")]);
  const { id } = await mutate("posts/save", author.cookie, owner, {
    title: "治理浏览器验收动态", topic: "合成验收", body: "用于核对举报、限制和撤销的合成内容。", kind: "NOTE",
  });
  const post = `/posts/${id}`;
  const staff = "/staff/moderation";
  const explanation = "这是一项合成的浏览器举报。";
  const restriction = "测试暂时限制这篇合成帖子。";
  const resolution = "独立复核后恢复合成动态。";
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const [writer, reader, firstReview, appealReview] = await Promise.all([author, reporter, moderator, reviewer].map(({ cookie }) => desktopSession(browser, cookie)));

    assert.equal((await reader.goto(origin + staff))?.status(), 404);
    await goto(reader, post);
    const comment = "用于验证原帖受限后通知同步的合成回复。";
    await reader.getByLabel("发表评论", { exact: true }).fill(comment);
    await reader.getByRole("button", { name: "发布评论", exact: true }).click();
    await reader.locator(".thread-list p.body-copy").filter({ hasText: comment }).waitFor();
    await goto(writer, "/inbox");
    const replyNotice = writer.getByRole("link", { name: "帖子收到回复", exact: true });
    await replyNotice.waitFor();
    const postReport = reader.locator("article.article .report-control");
    await postReport.locator("summary").click();
    await postReport.getByLabel("举报理由").fill(explanation);
    await postReport.getByRole("button", { name: "提交举报" }).click();
    await reader.getByText("举报已提交", { exact: true }).waitFor();
    await goto(reader, "/cases");
    await reader.getByText(explanation, { exact: true }).waitFor();

    await Promise.all([grant(author, "MODERATE"), grant(reporter, "MODERATE")]);
    for (const conflicted of [writer, reader]) {
      await goto(conflicted, staff);
      await conflicted.getByText("暂无待处理举报。", { exact: true }).waitFor();
    }
    await goto(firstReview, staff);
    await firstReview.locator(".review-row summary").click();
    await firstReview.getByText(explanation, { exact: true }).waitFor();
    await firstReview.getByLabel("处置理由（受影响的作者可见）").fill(restriction);
    await firstReview.getByRole("button", { name: "限制内容", exact: true }).click();
    await firstReview.getByText("暂无待处理举报。", { exact: true }).waitFor();
    assert.equal((await reader.goto(origin + post))?.status(), 404);

    await goto(reader, "/inbox");
    await reader.getByRole("link", { name: "审核进展", exact: true }).click();
    await reader.waitForURL(/\?report=.*#report-/);
    await reader.getByText(explanation, { exact: true }).waitFor();
    assert.equal(await reader.getByText(restriction, { exact: true }).count(), 0);
    await goto(writer, "/inbox");
    assert.equal(await replyNotice.count(), 0);
    await writer.getByRole("link", { name: "审核进展", exact: true }).click();
    await writer.waitForURL(/\?restriction=.*#restriction-/);
    const caseUrl = writer.url();
    await writer.getByText(restriction, { exact: true }).waitFor();
    assert.equal((await reader.goto(caseUrl))?.status(), 404);
    await selectIdentity(author.cookie, "ACADEMIC");
    assert.equal((await writer.reload())?.status(), 404);
    await goto(writer, "/cases");
    await writer.getByText("当前身份无处置记录。", { exact: true }).waitFor();
    await selectIdentity(author.cookie, "COMMUNITY");
    assert.equal((await writer.goto(caseUrl))?.status(), 200);
    await writer.getByText(restriction, { exact: true }).waitFor();
    await writer.getByText("提出申诉", { exact: true }).click();
    await writer.getByLabel("申诉理由").fill("申请独立复查该合成数据。");
    await writer.getByRole("button", { name: "提交申诉", exact: true }).click();
    await writer.getByText("申诉待处理", { exact: true }).waitFor();

    for (const conflicted of [firstReview, reader, writer]) {
      await goto(conflicted, staff);
      await conflicted.getByText("暂无可处理的申诉。", { exact: true }).waitFor();
    }
    await goto(appealReview, staff);
    await appealReview.locator(".review-row summary").click();
    await appealReview.getByLabel("复核理由（申诉者可见）").fill(resolution);
    await appealReview.getByRole("button", { name: "撤销并恢复内容", exact: true }).click();
    await appealReview.getByText("暂无可处理的申诉。", { exact: true }).waitFor();
    await goto(writer, "/inbox");
    assert.equal(await replyNotice.count(), 1);
    const caseNotices = writer.getByRole("link", { name: "审核进展", exact: true });
    assert.equal(await caseNotices.count(), 2);
    assert.equal(new URL(await caseNotices.first().getAttribute("href"), origin).href, caseUrl);
    await caseNotices.first().click();
    await writer.getByText(resolution, { exact: true }).waitFor();
    await goto(reader, post);
    await reader.getByRole("heading", { name: "治理浏览器验收动态" }).waitFor();
  } finally {
    await browser.close();
  }
});

test("two authors claim one paper and follow browser notifications into its public thread", { timeout: 60000 }, async () => {
  const [first, second, visitor, reviewer] = await Promise.all(Array.from({ length: 4 }, () => signup()));
  const [a, b, follower] = await Promise.all([
    setProfile(first.cookie, "ACADEMIC", "Avery Lin"), setProfile(second.cookie, "ACADEMIC", "Morgan Chen"),
    setProfile(visitor.cookie, "COMMUNITY", "讨论流程测试读者"), setProfile(reviewer.cookie, "COMMUNITY", "认领验收核验员"),
  ]);
  await Promise.all([grant(reviewer, "VERIFY"), grant(first, "VERIFY")]);
  const { id } = await mutate("papers/import", visitor.cookie, follower, { doi: "10.55555/academic-test-discussion" });
  const paper = `/papers/${id}`;
  const staff = "/staff/verification";
  const proof = "仅用于浏览器验收的合成认领依据";
  const question = "图三对照条件是否可以复现？";
  const answer = "我们使用了相同的参数和固定随机种子。";
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const [firstPage, secondPage, reader, verifier] = await Promise.all([first, second, visitor, reviewer].map(({ cookie }) => desktopSession(browser, cookie)));
    for (const [page, author] of [[firstPage, "1. Avery Lin"], [secondPage, "2. Morgan Chen"]]) {
      await goto(page, paper);
      await page.getByText("申请认领这篇论文", { exact: true }).click();
      await page.getByLabel("论文中的署名").selectOption({ label: author });
      await page.getByLabel("核验依据（仅审核人员可见）").fill(proof);
      await page.getByRole("button", { name: "提交认领申请" }).click();
      await page.getByText("待审核", { exact: true }).waitFor();
    }
    await goto(firstPage, staff);
    assert.equal(await firstPage.locator(".review-row summary").filter({ hasText: "Avery Lin" }).count(), 0);
    await firstPage.locator(".review-row summary").filter({ hasText: "Morgan Chen" }).waitFor();
    assert.equal((await reader.goto(origin + staff))?.status(), 404);
    await goto(verifier, staff);
    for (const name of ["Avery Lin", "Morgan Chen"]) {
      const claim = verifier.locator(".review-row").filter({ hasText: name });
      await claim.locator("summary").click();
      await claim.getByText(proof, { exact: true }).waitFor();
      await claim.getByLabel("核验结论与理由").fill("合成署名与核验证据已经独立核对。");
      await claim.getByRole("button", { name: "核验通过" }).click();
      await verifier.getByRole("status").filter({ hasText: "已保存" }).waitFor();
      await verifier.getByRole("link", { name: "已通过", exact: true }).click();
      await claim.locator("summary").filter({ hasText: "已通过" }).waitFor();
      await verifier.getByRole("link", { name: "待审核", exact: true }).click();
    }
    for (const [page, actor] of [[firstPage, a], [secondPage, b]]) {
      await goto(page, `/profiles/${actor.current.id}`);
      await page.locator(".paper-row").getByRole("link", { name: "Research Reproducibility Fixture", exact: true }).waitFor();
      assert.equal(await page.getByText(proof, { exact: true }).count(), 0);
    }
    const digestPage = await browser.newPage({ viewport: mobileSize, isMobile: true, hasTouch: true });
    await setBrowserSession(digestPage.context(), second.cookie);
    await goto(digestPage, paper);
    await digestPage.getByText("论文讨论通知设置", { exact: true }).click();
    await digestPage.getByLabel("当前身份的通知方式").selectOption("SUMMARY");
    await digestPage.getByRole("button", { name: "保存设置", exact: true }).click();
    await digestPage.getByRole("status").filter({ hasText: "已保存" }).waitFor();

    await goto(reader, paper);
    await reader.getByLabel("图表编号").fill("Fig. 3");
    await reader.getByLabel("发表评论").fill(question);
    await reader.getByRole("button", { name: "发布评论", exact: true }).click();
    await reader.waitForURL(/#comment-/);
    const firstComment = new URL(reader.url()).hash;
    for (const page of [firstPage, digestPage]) {
      await goto(page, "/inbox");
      if (page === digestPage) {
        const digest = page.locator("details[id^='digest-']").filter({ hasText: "Research Reproducibility Fixture" });
        await digest.locator("summary").getByText("1 条讨论提醒 · 1 条未读", { exact: true }).waitFor();
        await digest.locator("summary").click();
        await digest.getByRole("button", { name: "标为已读", exact: true }).click();
        await page.waitForURL(/\?digest=.*#digest-/);
        await digest.locator("summary").getByText("1 条讨论提醒", { exact: true }).waitFor();
        assert.equal(await digest.getAttribute("open"), "");
        await checkLayout(page);
      }
      const notice = page.getByRole("link", { name: "已认领的论文有新评论", exact: true });
      await notice.waitFor();
      assert.equal(await notice.count(), 1);
      await notice.click();
      await page.locator(firstComment).getByText(question, { exact: true }).waitFor();
    }
    await firstPage.locator(firstComment).getByText("回复", { exact: true }).click();
    await firstPage.getByLabel("回复内容").fill(answer);
    await firstPage.getByRole("button", { name: "发布回复", exact: true }).click();
    await firstPage.locator(".thread-list p.body-copy").filter({ hasText: answer }).waitFor();
    await goto(reader, "/inbox");
    await reader.getByRole("link", { name: "你的论文评论有新回复", exact: true }).click();
    await reader.getByText(answer, { exact: true }).waitFor();
    const replyLocator = new URL(reader.url()).hash;
    await reader.getByText("已认证作者", { exact: true }).waitFor();
    await selectIdentity(first.cookie, "COMMUNITY");
    await goto(firstPage, "/inbox");
    await firstPage.getByText("当前身份暂无通知。", { exact: true }).waitFor();

    await seedApprovedClaims(b.current.id, 24);
    await withTestDatabase((client) => client.query(
      `UPDATE "PaperClaim" SET "createdAt" = TIMESTAMP '2020-01-01' WHERE "paperId" = $1 AND "identityId" = $2`, [id, a.current.id],
    ));
    await goto(verifier, staff);
    await verifier.getByRole("link", { name: "已通过", exact: true }).click();
    const oldClaim = verifier.locator(".review-row").filter({ hasText: /Avery Lin · Research Reproducibility Fixture/ });
    assert.equal(await oldClaim.count(), 0);
    await verifier.getByRole("link", { name: "更多论文认领", exact: true }).click();
    await oldClaim.locator("summary").click();
    await oldClaim.getByLabel("核验结论与理由").fill("复核合成历史材料后撤销。");
    await oldClaim.getByRole("button", { name: "撤销认证", exact: true }).click();
    await verifier.getByRole("status").filter({ hasText: "已保存" }).waitFor();
    assert.ok(new URL(verifier.url()).searchParams.has("claimsBefore"));
    await verifier.getByRole("link", { name: "已撤销", exact: true }).click();
    await oldClaim.locator("summary").click();
    assert.equal(await oldClaim.getByRole("button").count(), 0);
    await goto(reader, paper);
    await reader.getByText(answer, { exact: true }).waitFor();
    assert.equal(await reader.getByText("已认证作者", { exact: true }).count(), 0);
    await goto(reader, `/profiles/${a.current.id}`);
    assert.equal(await reader.locator(".paper-row").getByRole("link", { name: "Research Reproducibility Fixture", exact: true }).count(), 0);

    await withTestDatabase((client) => client.query(`INSERT INTO "PaperComment" ("id","paperId","authorId","body","createdAt","requestKey","category")
      SELECT gen_random_uuid()::text, $1, $2, '合成讨论分页记录', now() + n * interval '1 second', gen_random_uuid()::text, 'METHOD'
      FROM generate_series(1, 81) AS fixtures(n)`, [id, follower.current.id]));
    await goto(reader, "/inbox");
    await reader.getByRole("link", { name: "你的论文评论有新回复", exact: true }).click();
    const reply = reader.locator(replyLocator);
    await reply.getByText(answer, { exact: true }).waitFor();
    await reply.getByRole("link", { name: "查看上一级评论", exact: true }).click();
    await reader.waitForURL(`**${firstComment}`);
    await reader.locator(firstComment).getByText(question, { exact: true }).waitFor();

    await selectIdentity(first.cookie, "ACADEMIC");
    await goto(firstPage, `${paper}?comment=${replyLocator.replace("#comment-", "")}${replyLocator}`);
    const ownReply = firstPage.locator(replyLocator);
    await ownReply.getByText("删除自己的评论", { exact: true }).click();
    await ownReply.getByRole("button", { name: "确认删除", exact: true }).click();
    await ownReply.waitFor({ state: "detached" });
    await goto(reader, "/inbox");
    assert.equal(await reader.getByRole("link", { name: "你的论文评论有新回复", exact: true }).count(), 0);
  } finally {
    await browser.close();
  }
});

test("group invitations and approval links respect the active identity through revocation", { timeout: 60000 }, async () => {
  const [owner, visitor] = await Promise.all([signup(), signup()]);
  const [organizer, academic] = await Promise.all([
    setProfile(owner.cookie, "ACADEMIC", "群组流程管理员"), setProfile(visitor.cookie, "ACADEMIC", "指定受邀学者"),
  ]);
  const community = await setProfile(visitor.cookie, "COMMUNITY", "受邀者的另一笔名");
  const common = { topic: "方法验证", description: "只使用合成数据。" };
  const privateGroup = await mutate("groups/create", owner.cookie, organizer, { ...common, name: "限身份的私密群", visibility: "PRIVATE" });
  const reviewGroup = await mutate("groups/create", owner.cookie, organizer, { ...common, name: "需审核的科研群", visibility: "APPLY" });
  const privatePath = `/groups/${privateGroup.id}`;
  const reviewPath = `/groups/${reviewGroup.id}`;
  const post = await mutate("groups/posts", owner.cookie, organizer, { id: privateGroup.id, title: "仅成员可见的群帖", body: "群内合成内容。" });
  const postPath = `${privatePath}/posts/${post.id}`;
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const [manager, member] = await Promise.all([owner, visitor].map(({ cookie }) => desktopSession(browser, cookie)));
    await goto(manager, privatePath);
    await manager.getByText("邀请成员", { exact: true }).click();
    await manager.getByLabel("公开主页链接或身份 ID").fill(`${origin}/profiles/${academic.current.id}`);
    await manager.getByRole("button", { name: "发送邀请" }).click();
    await manager.getByText("已保存", { exact: true }).waitFor();

    await goto(member, "/inbox/invitations");
    await member.getByText("当前身份暂无有效邀请。", { exact: true }).waitFor();
    assert.equal((await member.goto(origin + privatePath))?.status(), 404);
    await selectIdentity(visitor.cookie, "ACADEMIC");
    await goto(member, "/inbox/invitations");
    await member.getByRole("heading", { name: "限身份的私密群" }).waitFor();
    await member.getByRole("button", { name: "接受邀请并入群" }).click();
    await member.getByRole("link", { name: "仅成员可见的群帖" }).click();
    await member.getByRole("heading", { name: "仅成员可见的群帖" }).waitFor();
    await goto(member, "/inbox/invitations");
    await member.getByText("当前身份暂无有效邀请。", { exact: true }).waitFor();

    await goto(manager, privatePath);
    const roster = manager.locator("#members");
    assert.equal(await roster.locator(`a[href="/profiles/${community.current.id}"]`).count(), 0);
    await manager.getByText("编辑公告", { exact: true }).click();
    await manager.getByLabel("公告内容").fill("仅受邀成员的合成公告。");
    await manager.getByRole("button", { name: "保存公告" }).click();
    await manager.locator("#announcement p.body-copy").filter({ hasText: "仅受邀成员的合成公告。" }).waitFor();
    await goto(member, "/inbox");
    await member.locator(`a[href="${privatePath}#announcement"]`).click();
    await member.locator("#announcement p.body-copy").filter({ hasText: "仅受邀成员的合成公告。" }).waitFor();

    const target = roster.locator(".member-row").filter({ hasText: "指定受邀学者" });
    await target.getByText("管理成员", { exact: true }).click();
    await target.getByRole("button", { name: "移出群组" }).click();
    await target.waitFor({ state: "detached" });
    assert.equal((await member.goto(origin + postPath))?.status(), 404);
    await goto(member, "/inbox");
    assert.equal(await member.locator(`a[href^="${privatePath}"]`).count(), 0);

    await selectIdentity(visitor.cookie, "COMMUNITY");
    await goto(member, reviewPath);
    await member.getByRole("button", { name: "申请加入" }).click();
    await member.getByText("通过入群审核后可阅读群组讨论。", { exact: true }).waitFor();
    await member.getByText("待审核", { exact: true }).waitFor();
    await goto(manager, "/inbox");
    await manager.getByRole("link", { name: "科研群组动态", exact: true }).click();
    await manager.waitForURL(/\?members=pending#members$/);
    const application = roster.locator(".member-row").filter({ hasText: "受邀者的另一笔名" });
    await application.getByText("管理成员", { exact: true }).click();
    await application.getByRole("button", { name: "通过申请" }).click();
    await roster.getByText("此页没有待审核申请。", { exact: true }).waitFor();
    await goto(member, "/inbox");
    const approval = member.locator(`a[href="${reviewPath}"]`);
    await approval.click();
    await member.getByText("发布群组讨论", { exact: true }).waitFor();
    await goto(manager, reviewPath);
    const admitted = roster.locator(".member-row").filter({ hasText: "受邀者的另一笔名" });
    await admitted.getByText("管理成员", { exact: true }).click();
    await admitted.getByRole("button", { name: "移出群组" }).click();
    await admitted.waitFor({ state: "detached" });
    await goto(member, "/inbox");
    assert.equal(await approval.count(), 0);
    await goto(member, reviewPath);
    await member.getByRole("button", { name: "申请加入" }).click();
    await member.getByText("待审核", { exact: true }).waitFor();
    await goto(manager, `${reviewPath}?members=pending#members`);
    await application.getByText("管理成员", { exact: true }).click();
    await application.getByRole("button", { name: "拒绝申请" }).click();
    await application.waitFor({ state: "detached" });
    await goto(member, "/inbox");
    await member.getByRole("link", { name: "入群申请未通过", exact: true }).click();
    await member.getByText("通过入群审核后可阅读群组讨论。", { exact: true }).waitFor();
  } finally {
    await browser.close();
  }
});

test("private messages can be reported by the recipient and withdrawn by the sender", { timeout: 60000 }, async () => {
  const [sender, recipient, moderator] = await Promise.all([signup(), signup(), signup()]);
  const [author, receiver] = await Promise.all([
    setProfile(sender.cookie, "COMMUNITY", "私信流程发送人"), setProfile(recipient.cookie, "COMMUNITY", "私信流程收件人"),
    setProfile(moderator.cookie, "COMMUNITY", "私信流程审核员"),
  ]);
  await Promise.all([grant(moderator, "MODERATE"), grant(moderator, "PRIVATE_REVIEW")]);
  const reportedText = "用于验证私信举报的合成文字。";
  const withdrawnText = "用于验证发送人撤回的合成文字。";
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const [writer, reader, reviewer] = await Promise.all([sender, recipient, moderator].map(({ cookie }) => desktopSession(browser, cookie)));
    const writerPath = `/messages/${receiver.current.id}`;
    const readerPath = `/messages/${author.current.id}`;
    const notice = reader.getByRole("link", { name: "收到私信", exact: true });
    const send = async (text) => {
      await writer.getByLabel("私信内容").fill(text);
      await writer.getByRole("button", { name: "发送私信" }).click();
      await writer.locator("article.dm").getByText(text, { exact: true }).waitFor();
    };
    await goto(writer, writerPath);
    await send(reportedText);
    await goto(reader, "/inbox");
    await notice.click();
    await reader.locator("article.dm").getByText(reportedText, { exact: true }).waitFor();
    await reader.locator("article.dm .report-control summary").click();
    await reader.getByLabel("举报理由").fill("需要专项权限审核这条合成私信。");
    await reader.getByRole("button", { name: "提交举报" }).click();
    await reader.getByText("举报已提交", { exact: true }).waitFor();

    await goto(reviewer, "/staff/moderation");
    const report = reviewer.locator(".review-row").filter({ hasText: reportedText });
    await report.locator("summary").click();
    await report.getByLabel("处置理由（受影响的作者可见）").fill("测试限制合成文字并同步收件箱。");
    await report.getByRole("button", { name: "限制内容" }).click();
    await report.waitFor({ state: "detached" });
    await goto(reader, readerPath);
    await reader.getByText("当前身份与对方暂无对话。", { exact: true }).waitFor();
    await goto(reader, "/inbox");
    assert.equal(await notice.count(), 0);

    await goto(writer, writerPath);
    await send(withdrawnText);
    await goto(reader, "/inbox");
    await notice.waitFor();
    await writer.getByText("撤回私信", { exact: true }).click();
    await writer.getByRole("button", { name: "确认撤回" }).click();
    await writer.getByText("当前身份与对方暂无对话。", { exact: true }).waitFor();
    await goto(reader, readerPath);
    assert.equal(await reader.locator("article.dm").count(), 0);
    await goto(reader, "/inbox");
    assert.equal(await notice.count(), 0);

    const removed = await mutate("messages/send", sender.cookie, author, { id: receiver.current.id, body: "隔离库中将移除的合成私信。" });
    const removedReason = "核对原私信缺失后能否结案。";
    await mutate("reports/create", recipient.cookie, receiver, { type: "DIRECT_MESSAGE", id: removed.id, reason: removedReason });
    await withTestDatabase((client) => client.query('DELETE FROM "DirectMessage" WHERE "id" = $1', [removed.id]));
    await goto(reviewer, "/staff/moderation");
    const record = reviewer.locator(".review-row").filter({ hasText: removedReason });
    await record.locator("summary").click();
    await record.getByText("原内容已不可用。", { exact: true }).waitFor();
    assert.equal(await record.getByRole("button", { name: "限制内容" }).count(), 0);
    await record.getByLabel("处置理由（受影响的作者可见）").fill("原私信已不可用，结束合成举报。");
    await record.getByRole("button", { name: "驳回举报" }).click();
    await record.waitFor({ state: "detached" });
  } finally {
    await browser.close();
  }
});

test("the global identity switch remains usable with long names at a 320px viewport", { timeout: 60000 }, async () => {
  const { cookie } = await signup();
  const academic = "长学术姓名验证".repeat(8);
  const community = "跨设备社区昵称".repeat(8);
  await setProfile(cookie, "ACADEMIC", academic);
  await setProfile(cookie, "COMMUNITY", community);
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const desktop = await desktopSession(browser, cookie);
    const desktopErrors = monitor(desktop);
    await goto(desktop, "/papers");
    const active = (page, role, name) => page.getByRole("banner").getByRole("link", { name: `当前身份 · ${role} · ${name} · 切换身份`, exact: true });
    await active(desktop, "社区身份", community).waitFor();
    assert.ok(!(await desktop.getByRole("banner").innerText()).includes(academic));
    await checkLayout(desktop);
    await save(desktop, "academic-identity-header-desktop.png");

    const context = await browser.newContext({ viewport: { width: 320, height: 720 }, isMobile: true, hasTouch: true });
    await setBrowserSession(context, cookie);
    const mobile = await context.newPage();
    const mobileErrors = monitor(mobile);
    await goto(mobile, "/groups");
    await checkLayout(mobile);
    const switcher = active(mobile, "社区身份", community);
    await switcher.focus();
    await mobile.keyboard.press("Enter");
    await mobile.getByRole("heading", { name: "身份管理" }).waitFor();
    await mobile.getByRole("button", { name: "切换至学术身份" }).click();
    await active(mobile, "学术身份", academic).waitFor();
    await goto(mobile, "/groups");
    await active(mobile, "学术身份", academic).waitFor();
    assert.ok(!(await mobile.getByRole("banner").innerText()).includes(community));
    assert.equal(await mobile.locator("main .identity-tag:visible").count(), 0);
    await checkLayout(mobile);
    await save(mobile, "academic-identity-header-mobile.png");
    await mobile.getByText("创建科研群组", { exact: true }).click();
    await mobile.locator("main form .identity-tag").filter({ hasText: academic }).waitFor();
    assert.deepEqual(desktopErrors, []);
    assert.deepEqual(mobileErrors, []);
  } finally {
    await browser.close();
  }
});

test("search results continue beyond the first page without dropping the category or query", { timeout: 60000 }, async () => {
  const { cookie } = await signup();
  const creator = await setProfile(cookie, "COMMUNITY", "检索流程作者");
  await withTestDatabase((client) => client.query(`INSERT INTO "Post" ("id","authorId","title","body","topic","kind","createdAt","updatedAt")
    SELECT gen_random_uuid()::text,$1,'检索翻页专项 ' || n,'合成搜索结果','检索','NOTE',now() - n * interval '1 second',now()
    FROM generate_series(1,22) AS samples(n)`, [creator.current.id]));
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const page = await browser.newPage({ viewport: mobileSize, isMobile: true, hasTouch: true });
    await goto(page, `/search?q=${encodeURIComponent("检索翻页专项")}`);
    await page.getByRole("navigation", { name: "搜索类型" }).getByRole("link", { name: "动态", exact: true }).click();
    await page.getByText("共 22 条公开结果", { exact: true }).waitFor();
    await page.getByRole("navigation", { name: "搜索结果分页" }).getByRole("link", { name: "下一页" }).click();
    await page.getByRole("link", { name: "检索翻页专项 21", exact: true }).waitFor();
    await page.getByText("共 22 条公开结果", { exact: true }).waitFor();
    assert.equal(await page.getByRole("link", { name: "检索翻页专项 1", exact: true }).count(), 0);
    const { searchParams } = new URL(page.url());
    assert.equal(searchParams.get("q"), "检索翻页专项");
    assert.equal(searchParams.get("type"), "posts");
    assert.equal(searchParams.get("page"), "2");
    await page.getByRole("link", { name: "上一页", exact: true }).click();
    await page.getByRole("link", { name: "检索翻页专项 1", exact: true }).waitFor();
    await checkLayout(page);
  } finally {
    await browser.close();
  }
});

test("academic profiles page verified papers independently from public activity on mobile", { timeout: 60000 }, async () => {
  const { cookie } = await signup();
  const creator = await setProfile(cookie, "ACADEMIC", "长成果列表学者");
  await seedApprovedClaims(creator.current.id, 13);
  await withTestDatabase((client) => client.query(`INSERT INTO "Post" ("id","authorId","title","body","topic","kind","createdAt","updatedAt")
    SELECT gen_random_uuid()::text, $1, '成果页科研动态 ' || n, '合成科研动态', '科研', 'NOTE', now() - n * interval '1 second', now()
    FROM generate_series(1, 21) AS samples(n)`, [creator.current.id]));
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const page = await browser.newPage({ viewport: mobileSize, isMobile: true, hasTouch: true });
    const errors = monitor(page);
    await goto(page, `/profiles/${creator.current.id}`);
    const publications = page.locator(".paper-row h2 a");
    assert.equal(await publications.count(), 12);
    const firstIds = await publications.evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    await page.getByRole("link", { name: "更多核验论文", exact: true }).click();
    await page.waitForURL(/papersPage=2#publications$/);
    assert.equal(await publications.count(), 1);
    const older = await publications.getAttribute("href");
    assert.ok(!firstIds.includes(older));
    await page.getByRole("link", { name: "较早的动态", exact: true }).click();
    await page.getByRole("link", { name: "成果页科研动态 21", exact: true }).waitFor();
    assert.equal(await publications.getAttribute("href"), older);
    const cursor = new URL(page.url()).searchParams.get("before");
    assert.ok(cursor);
    await page.locator("section").filter({ has: page.locator("#publications") })
      .getByRole("link", { name: "返回第一页", exact: true }).click();
    await page.waitForURL(/#publications$/);
    assert.equal(new URL(page.url()).searchParams.get("before"), cursor);
    assert.equal(await publications.count(), 12);
    await checkLayout(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test("the paper library keeps searches and failed imports on the requested page", { timeout: 60000 }, async () => {
  const { cookie } = await signup();
  await setProfile(cookie, "COMMUNITY", "论文库翻页测试读者");
  const keyword = "论文库浏览器续页";
  await withTestDatabase((client) => client.query(`INSERT INTO "Paper" ("id","source","sourceId","title","acquiredAt")
    SELECT gen_random_uuid()::text, 'library-browser-fixture', 'record-' || n, $1 || ' ' || n, now() - n * interval '1 second'
    FROM generate_series(1, 21) AS entries(n)`, [keyword]));
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const page = await browser.newPage({ viewport: mobileSize, isMobile: true, hasTouch: true });
    const results = page.getByRole("navigation", { name: "论文结果分页" });
    await goto(page, "/papers");
    await page.getByRole("textbox", { name: "论文检索" }).fill(keyword);
    await page.getByRole("button", { name: "搜索", exact: true }).click();
    await results.getByRole("link", { name: "下一页" }).click();
    await page.getByRole("link", { name: keyword + " 21", exact: true }).waitFor();
    const secondPage = new URL(page.url());
    assert.equal(secondPage.searchParams.get("q"), keyword);
    assert.equal(secondPage.searchParams.get("page"), "2");
    await checkLayout(page);
    await results.getByRole("link", { name: "上一页" }).click();
    await page.getByRole("link", { name: keyword + " 1", exact: true }).waitFor();

    const context = await browser.newContext({ javaScriptEnabled: false });
    await setBrowserSession(context, cookie);
    const native = await context.newPage();
    await goto(native, secondPage.pathname + secondPage.search);
    await native.getByText("从 Crossref 导入 DOI", { exact: true }).click();
    await native.getByLabel("DOI", { exact: true }).fill("10.55555/source-down");
    await native.getByRole("button", { name: "查找并导入" }).click();
    await native.getByRole("alert").getByText("论文元数据来源暂时不可用，请稍后重试。").waitFor();
    assert.equal(new URL(native.url()).searchParams.get("page"), "2");
    assert.equal(new URL(native.url()).searchParams.get("q"), keyword);
    await native.getByRole("link", { name: keyword + " 21", exact: true }).waitFor();
  } finally {
    await browser.close();
  }
});

test("search suggestions allow keyboard selection and leave ordinary Enter search available", { timeout: 60000 }, async () => {
  const ids = [randomUUID(), randomUUID()];
  const keyword = "Search Keyboard Fixture";
  await withTestDatabase((client) => client.query(`INSERT INTO "Paper" ("id","source","sourceId","title","acquiredAt")
    SELECT id, 'keyboard-search-fixture', id, $2 || ' ' || n, now() - n * interval '1 second'
    FROM unnest($1::text[]) WITH ORDINALITY AS setup(id,n)`, [ids, keyword]));
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const page = await browser.newPage({ viewport: desktopSize });
    await goto(page, "/search");
    const field = page.getByRole("searchbox", { name: "搜索关键词" });
    const suggestions = page.getByRole("navigation", { name: "搜索建议" });
    const first = suggestions.getByRole("link").nth(0);
    const second = suggestions.getByRole("link").nth(1);
    const focused = (item) => item.evaluate((element) => document.activeElement === element);
    await field.fill(keyword);
    await second.waitFor();
    await field.press("ArrowDown");
    assert.equal(await focused(first), true);
    await page.keyboard.press("ArrowDown");
    assert.equal(await focused(second), true);
    await page.keyboard.press("Home");
    assert.equal(await focused(first), true);
    await page.keyboard.press("Escape");
    await suggestions.waitFor({ state: "hidden" });
    assert.equal(await focused(field), true);
    await field.press("Enter");
    await page.waitForURL((url) => url.pathname === "/search" && url.searchParams.get("q") === keyword);
    await page.getByRole("link", { name: keyword + " 1", exact: true }).waitFor();
    await field.fill(keyword + " 2");
    await first.waitFor();
    await field.press("ArrowDown");
    assert.equal(await focused(first), true);
    await page.keyboard.press("Enter");
    await page.waitForURL(`**/papers/${ids[1]}`);
    await page.getByRole("heading", { level: 1, name: keyword + " 2" }).waitFor();
  } finally {
    await browser.close();
  }
});

test("traditional Chinese recovery reloads the same page after route and layout failures", { timeout: 60000 }, async () => {
  const { cookie } = await signup();
  await setProfile(cookie, "COMMUNITY", "合成恢復帳號");
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const publicPage = await browser.newPage({ viewport: mobileSize, isMobile: true, hasTouch: true });
    const signedIn = await desktopSession(browser, cookie);
    for (const page of [publicPage, signedIn]) {
      await page.context().addCookies([{ name: "academic-language", value: "zh-Hant", url: origin }]);
    }
    for (const [page, path, table, heading] of [
      [publicPage, "/?tab=latest", "Post", /^科研/],
      [signedIn, "/settings/identities", "Identity", /身[分份]管理/],
    ]) {
      await withTestDatabase(async (client) => {
        await client.query(`ALTER TABLE "${table}" RENAME TO "${table}_recovery_fixture"`);
        try {
          await page.goto(origin + path, { waitUntil: "domcontentloaded" });
          await page.getByRole("heading", { name: "暫時無法載入", exact: true }).waitFor({ timeout: 7000 });
          assert.equal(await page.locator("html").getAttribute("lang"), "zh-Hant");
          assert.ok(!(await page.locator("body").innerText()).includes("_recovery_fixture"));
          await checkLayout(page);
          await save(page, `design-recovery-${page.viewportSize().width}.png`);
        } finally {
          await client.query(`ALTER TABLE "${table}_recovery_fixture" RENAME TO "${table}"`);
        }
      });
      await page.getByRole("button", { name: "重新載入", exact: true }).click();
      await page.getByRole("heading", { level: 1, name: heading }).waitFor();
      assert.equal(page.url(), origin + path);
    }
  } finally {
    await browser.close();
  }
});

test("mobile papers keep long bylines readable and the last author can still claim", { timeout: 60000 }, async () => {
  const { cookie } = await signup();
  const finalAuthor = "署名合成作者 60";
  const context = await setProfile(cookie, "ACADEMIC", finalAuthor);
  const paper = randomUUID();
  await withTestDatabase(async (client) => {
    await client.query(`INSERT INTO "Paper" ("id","doi","source","sourceId","title")
      VALUES ($1,'10.55555/long-author-roster','browser-fixture',$1,'多作者合成论文')`, [paper]);
    await client.query(`INSERT INTO "PaperAuthor" ("id","paperId","position","name","affiliation")
      SELECT gen_random_uuid()::text, $1, n, '署名合成作者 ' || n, '合成机构 ' || n
      FROM generate_series(1,60) AS authors(n)`, [paper]);
  });
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 720 }, isMobile: true, hasTouch: true });
    await setBrowserSession(page.context(), cookie);
    await goto(page, `/papers/${paper}`);
    await page.getByRole("heading", { name: "多作者合成论文", exact: true }).waitFor();
    const byline = page.locator(".paper-byline");
    const summary = byline.getByText("查看全部署名 · 60 位作者", { exact: true });
    await summary.waitFor({ timeout: 5000 });
    assert.equal(await byline.getByText(finalAuthor, { exact: true }).isVisible(), false);
    await page.getByRole("link", { name: "访问原文", exact: true }).waitFor();
    await page.getByRole("link", { name: "查看公开讨论", exact: true }).click();
    await page.waitForURL("**#discussion");
    await checkLayout(page);
    await summary.click();
    await byline.getByText(finalAuthor, { exact: true }).scrollIntoViewIfNeeded();
    await byline.getByText("合成机构 60", { exact: true }).waitFor();
    assert.equal(await byline.locator("ol li").count(), 60);
    await checkLayout(page);
    await page.getByText("申请认领这篇论文", { exact: true }).click();
    await page.getByLabel("论文中的署名").selectOption({ label: "60. " + finalAuthor });
    await page.getByLabel("核验依据（仅审核人员可见）").fill("合成测试，验证完整署名里的末位作者仍能提交。");
    await page.getByRole("button", { name: "提交认领申请", exact: true }).click();
    await page.getByText("待审核", { exact: true }).waitFor();
    await withTestDatabase(async (client) => {
      const { rows } = await client.query(`SELECT a."position" FROM "PaperClaim" c JOIN "PaperAuthor" a ON a."id" = c."paperAuthorId"
        WHERE c."paperId" = $1 AND c."identityId" = $2`, [paper, context.current.id]);
      assert.deepEqual(rows, [{ position: 60 }]);
    });
  } finally {
    await browser.close();
  }
});

test("the redesigned feed preserves identity, focus and position when interacting with a post", { timeout: 60000 }, async () => {
  const [reader, writer] = await Promise.all([signup(), signup()]);
  await setProfile(reader.cookie, "ACADEMIC", "章亦然");
  await setProfile(reader.cookie, "COMMUNITY", "海风研究笔记");
  const author = await setProfile(writer.cookie, "COMMUNITY", "可复现工作台");
  const topic = "开放科研方法";
  const title = "如何为数据清洗步骤建立可回溯的记录？";
  const action = await mutate("posts/save", writer.cookie, author, { title, topic, kind: "QUESTION", body: "想交流自动记录脚本、版本和人工修订的做法。" });
  assert.ok(action.id);
  for (let i = 1; i <= 4; i++) {
    await mutate("posts/save", writer.cookie, author, { title: `研究方法札记 ${i}`, topic, kind: "NOTE", body: "用于浏览器校验信息流的合成内容。" });
  }
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 320, height: 650 }, isMobile: true, hasTouch: true });
    await setBrowserSession(context, reader.cookie);
    const page = await context.newPage();
    page.setDefaultTimeout(9000);
    const path = `/?tab=latest&topic=${encodeURIComponent(topic)}`;
    await goto(page, path + "&before=invalid-cursor");
    const card = page.locator(".post-preview").filter({ has: page.getByRole("heading", { name: title }) });
    await card.getByText("待解答", { exact: true }).waitFor();
    assert.equal(await page.getByRole("link", { name: "返回第一页" }).count(), 0);
    assert.equal(await card.getByRole("link", { name: `#${topic}` }).getAttribute("href"), path);
    await goto(page, path);
    const bookmark = card.getByRole("button", { name: "收藏", exact: true });
    await bookmark.scrollIntoViewIfNeeded();
    await bookmark.focus();
    const before = await page.evaluate(() => window.scrollY);
    await bookmark.press("Enter");
    await card.getByRole("button", { name: "取消收藏", exact: true }).waitFor();
    assert.equal(page.url(), origin + path);
    assert.equal(await card.getByRole("button", { name: "取消收藏", exact: true }).evaluate((button) => document.activeElement === button), true);
    assert.ok(Math.abs(await page.evaluate(() => window.scrollY) - before) < 40);
    const activeLike = card.getByRole("button", { name: "取消点赞 1", exact: true });
    const like = card.getByRole("button", { name: "点赞 0", exact: true });
    await page.route("**/api/v1/posts/like", (route) => route.abort(), { times: 1 });
    await like.click();
    await card.getByRole("alert").getByText("暂时无法完成，请稍后重试。").waitFor();
    assert.equal(await like.getAttribute("aria-pressed"), "false");
    await like.click();
    await activeLike.waitFor();
    assert.equal(await activeLike.getAttribute("aria-pressed"), "true");
    await goto(page, "/settings");
    await page.getByRole("navigation", { name: "账号入口" }).getByRole("link", { name: "收藏" }).click();
    await page.getByRole("link", { name: title, exact: true }).waitFor();
    await selectIdentity(reader.cookie, "ACADEMIC");
    await goto(page, path);
    assert.equal(await card.getByRole("button", { name: "收藏", exact: true }).getAttribute("aria-pressed"), "false");
    await card.getByRole("button", { name: "点赞 1", exact: true }).waitFor();
    await goto(page, "/saved");
    assert.equal(await page.getByRole("link", { name: title, exact: true }).count(), 0);
  } finally {
    await browser.close();
  }
});

test("major rebuilt surfaces work at 1440, 1024, 768, 390 and 320 pixels", { timeout: 90000 }, async () => {
  const [researcher, participant] = await Promise.all([signup(), signup()]);
  const scholar = await setProfile(researcher.cookie, "ACADEMIC", "梁清禾");
  await mutate("profiles/edit", researcher.cookie, scholar, {
    name: "梁清禾", institution: "合成生态研究中心", field: "城市生态与观测方法", bio: "关注城市绿地中的生物多样性以及长期监测的可复现方法。",
  });
  const reader = await setProfile(participant.cookie, "COMMUNITY", "城市观测记");
  await Promise.all([grant(participant, "MODERATE"), grant(participant, "VERIFY")]);
  const doi = "10.55555/academic-test-design";
  const paper = await mutate("papers/import", participant.cookie, reader, { doi });
  const { authors } = await json(`/api/v1/papers/${paper.id}`);
  const claim = await mutate("papers/claim", researcher.cookie, scholar, {
    id: paper.id, paperAuthorId: authors[0].id, evidence: "本地设计验收中的合成署名和核验资料。",
  });
  await mutate("staff/claims/decide", participant.cookie, reader, { id: claim.id, status: "APPROVED", reason: "已核对本地设计验收的合成署名。" });
  const comment = await mutate("papers/comment", participant.cookie, reader, {
    id: paper.id, requestKey: randomUUID(), category: "METHOD", figure: "Fig. 2B / § 3.1", body: "除了等间隔采样，是否有记录不同地点的误差区间？不同时间段的测量结果可能需要采用相同的校准标准才能比较。",
  });
  await mutate("papers/comment", researcher.cookie, scholar, { id: paper.id, parentId: comment.id, requestKey: randomUUID(), category: "METHOD", body: "可以把原始数据和校准脚本一起存档，方便后来的人复核。" });
  const common = { topic: "城市生态", description: "交流城市绿地、生物多样性监测和野外记录方法。" };
  const group = await mutate("groups/create", participant.cookie, reader, { ...common, name: "跨校城市生态观测组", visibility: "PUBLIC" });
  const privateGroup = await mutate("groups/create", researcher.cookie, scholar, { ...common, name: "合成私密研讨", visibility: "PRIVATE" });
  await mutate("messages/send", researcher.cookie, scholar, { id: reader.current.id, body: "下周的观测实验有空一起复核记录表吗？" });
  const post = await mutate("posts/save", researcher.cookie, scholar, {
    kind: "PAPER", ...common, title: "用开放数据回看一年的城市草地观测", body: "从日志、采样设计到误差估计，讨论可以从表中的异常窗口开始。", doi,
  });
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const desktop = await desktopSession(browser, participant.cookie);
    await goto(desktop, "/posts/new");
    await desktop.getByLabel("学科或话题").fill(common.topic);
    await desktop.getByLabel("标题").fill("两个季节的城市绿地物种观测");
    await desktop.getByLabel("正文").fill("把每周的观测累积起来，比较绿地边缘与内部的物种记录。欢迎分享你的采样设计。");
    const chart = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="860" height="520">
      <rect width="860" height="520" fill="#eef4ea"/><rect x="78" y="60" width="701" height="392" rx="8" fill="#fafdf8"/>
      <g stroke="#cadbd1"><path d="M90 145H768M90 210H768M90 275H768M90 340H768M90 405H768"/></g>
      <path fill="#b2d8c7" opacity=".54" d="M95 375 L180 311 L256 329 L330 256 L415 269 L510 199 L590 219 L680 132 L751 155 V408 H95Z"/>
      <path fill="none" stroke="#126c60" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="M95 375L180 311L256 329L330 256L415 269L510 199L590 219L680 132L751 155"/>
      <path fill="none" stroke="#ad7435" stroke-width="5" stroke-dasharray="12 8" d="M95 388L180 374L256 358L330 367L415 312L510 325L590 282L680 295L751 240"/>
      </svg>`)).png().toBuffer();
    await desktop.getByLabel("图片（选填，最多 5 MB）").setInputFiles({ name: "synthetic-field-series.png", mimeType: "image/png", buffer: chart });
    await desktop.getByRole("img", { name: "待上传图片预览" }).waitFor();
    await save(desktop, "design-editor-preview-1440.png");
    await desktop.getByRole("button", { name: "发布", exact: true }).click();
    await desktop.getByRole("heading", { name: "两个季节的城市绿地物种观测" }).waitFor();
    const imagePost = new URL(desktop.url()).pathname;
    const imageLink = desktop.getByRole("link", { name: /查看大图/ });
    await imageLink.focus();
    await imageLink.press("Enter");
    await desktop.getByRole("dialog", { name: "查看大图" }).waitFor();
    await save(desktop, "design-image-viewer-1440.png");
    await desktop.keyboard.press("Escape");
    await desktop.getByRole("dialog").waitFor({ state: "hidden" });
    assert.equal(await imageLink.evaluate((element) => document.activeElement === element), true);

    const routes = {
      feed: `/?topic=${encodeURIComponent(common.topic)}`,
      editor: "/posts/new",
      post: imagePost,
      "post-paper-link": `/posts/${post.id}`,
      papers: "/papers",
      paper: `/papers/${paper.id}`,
      discussion: `/papers/${paper.id}#discussion`,
      academic: `/profiles/${scholar.current.id}`,
      community: `/profiles/${reader.current.id}`,
      groups: "/groups",
      group: `/groups/${group.id}`,
      inbox: "/inbox",
      conversation: `/messages/${scholar.current.id}`,
      search: `/search?q=${encodeURIComponent(common.topic)}`,
      settings: "/settings/identities",
      account: "/settings",
      moderation: "/staff/moderation",
      verification: "/staff/verification",
      cases: "/cases",
    };
    for (const width of [1440, 1024, 768, 390, 320]) {
      const context = await browser.newContext({ viewport: { width, height: 850 }, isMobile: width <= 390, hasTouch: width <= 390 });
      await setBrowserSession(context, participant.cookie);
      const page = await context.newPage();
      for (const [label, path] of Object.entries(routes)) {
        if (label === "discussion") {
          await page.getByRole("link", { name: "查看公开讨论", exact: true }).click();
          await page.waitForURL(origin + path);
          await page.getByText("已认证作者", { exact: true }).waitFor();
        } else {
          await goto(page, path);
        }
        await page.locator("main h1").waitFor();
        await checkLayout(page);
        if (label === "feed") {
          const primary = page.getByRole("link", { name: "发布动态", exact: true });
          await primary.waitFor();
          assert.equal(await primary.count(), 1);
          assert.equal(await page.locator(".nav-compose:visible").count(), 0);
          if (width <= 790) {
            const search = page.getByRole("banner").getByRole("link", { name: "打开全站搜索", exact: true });
            await search.waitFor();
            assert.equal(await search.getAttribute("href"), "/search");
            assert.equal(await page.locator(".home-post-list").evaluate((list) =>
              getComputedStyle(list).gridTemplateColumns.split(" ").length), 1);
          }
          const completeImage = page.locator(".home-post-list .post-cover img").first();
          assert.equal(await completeImage.evaluate((image) => getComputedStyle(image).objectFit), "contain");
        }
        await save(page, `design-${label}-${width}.png`);
      }
      const denied = await page.goto(`${origin}/groups/${privateGroup.id}`);
      assert.equal(denied?.status(), 404);
      await page.getByRole("heading", { name: "内容不可访问" }).waitFor();
      assert.equal(await page.getByText("合成私密研讨", { exact: true }).count(), 0);
      await checkLayout(page);
      await save(page, `design-inaccessible-${width}.png`);
      await context.close();
    }
    const guest = await browser.newPage({ viewport: { width: 390, height: 850 }, isMobile: true, hasTouch: true });
    await goto(guest, "/");
    assert.equal(await guest.locator(".identity-switch").count(), 0);
    assert.equal(await guest.getByRole("button", { name: "收藏", exact: true }).count(), 0);
    await save(guest, "design-guest-390.png");
    await goto(guest, "/?tab=following");
    await guest.getByText("登录后可以查看关注的动态。").waitFor();
    await save(guest, "design-empty-390.png");
    await goto(guest, "/login");
    await checkLayout(guest);
    await save(guest, "design-login-390.png");

    await goto(desktop, "/");
    const account = desktop.locator(".account-menu summary");
    await account.focus();
    await account.press("Enter");
    await desktop.getByRole("navigation", { name: "账号", exact: true }).getByRole("link", { name: "账号设置" }).waitFor();
    await save(desktop, "design-account-menu-1440.png");
    await desktop.keyboard.press("Escape");
    assert.equal(await account.evaluate((element) => document.activeElement === element), true);
    const { promise, resolve } = Promise.withResolvers();
    await desktop.route((url) => url.pathname === "/groups", async (route) => {
      await promise;
      await route.continue();
    });
    try {
      await desktop.getByRole("navigation", { name: "主导航" }).getByRole("link", { name: "科研群组", exact: true }).click();
      await desktop.getByRole("status").getByText("正在加载内容…", { exact: true }).waitFor();
      await save(desktop, "design-pending-1440.png");
    } finally {
      resolve();
    }
    await desktop.getByRole("heading", { name: "科研群组", exact: true }).waitFor();
  } finally {
    await browser.close();
  }
});

test("discovery records actual reading and lets the active identity control recommendations", { timeout:45000 }, async () => {
  const [author, reader] = await Promise.all([signup(), signup()]);
  const writer = await setProfile(author.cookie,"COMMUNITY","偏好验收作者");
  await setProfile(reader.cookie,"COMMUNITY","偏好验收读者");
  const [paper, post] = await Promise.all([
    mutate("papers/import",author.cookie,writer,{doi:"10.55555/academic-test-design"}),
    mutate("posts/save",author.cookie,writer,{title:"偏好验收的野外观察动态",kind:"NOTE",topic:"野外观察",body:"在桌面和手机上检查正文确实被读到。"}),
  ]);
  const browser = await chromium.launch({executablePath,headless:true});
  try {
    const context = await browser.newContext({viewport:mobileSize,isMobile:true,hasTouch:true});
    await setBrowserSession(context,reader.cookie);
    const page = await context.newPage();
    page.setDefaultTimeout(13000);
    const errors = monitor(page);
    const recorded = kind => page.waitForResponse(response => {
      const request = response.request();
      return response.url().endsWith("/api/v1/discovery/visit") && response.ok() && request.postDataJSON().kind === kind;
    });
    const open = recorded("POST_OPEN");
    const read = recorded("POST_READ");
    await goto(page,`/posts/${post.id}`);
    await page.locator(".post-detail .body-copy").scrollIntoViewIfNeeded();
    await Promise.all([open, read]);
    const paperOpened = recorded("PAPER_OPEN");
    await goto(page,`/papers/${paper.id}`);
    await paperOpened;
    const discussion = recorded("PAPER_DISCUSSION");
    await page.getByRole("link",{name:"查看公开讨论"}).click();
    await page.locator("#discussion h2").scrollIntoViewIfNeeded();
    await discussion;
    await page.getByRole("button",{name:"收藏论文",exact:true}).click();
    await page.getByRole("button",{name:"取消收藏论文",exact:true}).waitFor();
    await goto(page,"/saved");
    assert.ok(await page.getByRole("link",{name:"Measuring Seasonal Change in Urban Green Space",exact:true}).isVisible());
    await goto(page,"/?tab=recommended");
    await page.getByText("推荐偏好",{exact:true}).click();
    await page.getByRole("button",{name:"关闭个性化推荐",exact:true}).click();
    await page.getByText("已保存",{exact:true}).waitFor();
    await page.getByText("推荐偏好",{exact:true}).click();
    assert.ok(await page.getByRole("button",{name:"开启个性化推荐",exact:true}).isVisible());
    await checkLayout(page);
    await save(page,"academic-discovery-preferences-mobile.png");
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
});
