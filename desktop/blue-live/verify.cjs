const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const base='http://127.0.0.1:3103';
const original='http://127.0.0.1:3101/?layout=board-grid&lang=zh-Hans';
const home=base+'/?layout=board-grid&lang=zh-Hans';
const api=(page,path,body)=>page.evaluate(async ([path,body])=>{
  const response=await fetch('/preview-api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:undefined);
  return [response.status,await response.json()];
},[path,body]);

(async()=>{
  const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
  try {
    for (const [width,height] of [[1440,900],[390,844]]) {
      const context=await browser.newContext({viewport:{width,height}});
      const page=await context.newPage();
      page.setDefaultTimeout(8000);
      const errors=[];
      page.on('pageerror',e=>{errors.push(e.message); console.error(e.stack)});
      page.on('response',r=>{if(r.status()>=400 && r.url().includes('preview-api') && !r.url().endsWith('/identity')) console.error(r.status(),r.url())});
      const titles=()=>page.locator('#feed .post h2 a').allTextContents();
      const nav=()=>page.locator('.global-nav :is(a,button):visible').allTextContents();
      await page.goto(original);
      await page.locator('#feed .post').first().waitFor();
      const oldNav=await nav();
      await page.goto(home);
      await page.locator('#feed .post').first().waitFor();
      const baseline=await titles();
      assert.equal(baseline.length,10);
      assert.deepEqual(await nav(),oldNav);
      assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
      assert.equal(await page.locator('#feed .post:not(.post-wide)').evaluateAll(nodes=>new Set(nodes.map(node=>Math.round(node.offsetLeft))).size),width===1440?4:2);
      const [status, community]=await api(page,'identity');
      assert.equal(status,200);
      assert.equal(community.current.kind,'COMMUNITY');
      const [, fixture]=await api(page,'fixtures');
      const note=Object.keys(fixture.posts).find(key=>fixture.posts[key]==='note');
      const waitVisit=(kind)=>page.waitForResponse(r=>r.url().endsWith('/discovery/visit')&&r.request().postDataJSON().kind===kind&&r.ok());
      await Promise.all([waitVisit('POST_OPEN'),page.locator('.post-note h2 a').click()]);
      await page.locator('#post-detail h1').waitFor();
      const saved=page.waitForResponse(r=>r.url().endsWith('/posts/bookmark')&&r.ok());
      await page.locator('[data-toggle="save"]').click();
      await saved;
      assert.equal((await api(page,'posts/'+note))[1].saved,true);
      if(width===390) {
        const read=waitVisit('POST_READ');
        await page.locator('.detail-body').scrollIntoViewIfNeeded();
        await read;
      }
      await page.goto(home);
      await page.locator('#feed .post').first().waitFor();
      const personalized=await titles();
      assert.notDeepEqual(personalized,baseline);
      assert.deepEqual(personalized,(await api(page,'posts?tab=recommended'))[1].map(post=>post.title));
      await page.screenshot({path:'joincept-live-'+width+'.png'});
      const account=page.locator('.account summary');
      await account.click();
      await page.locator('.identity-menu [data-identity="academic"]').click();
      await page.waitForFunction(()=>document.querySelector('.account summary').getAttribute('aria-label')==='学术身份');
      const [, academic]=await api(page,'identity');
      assert.notEqual(academic.current.id,community.current.id);
      assert.deepEqual(await titles(),baseline);
      assert.equal((await api(page,'posts/'+note))[1].saved,false);
      const stale=await api(page,'posts/like',{id:note,active:true,expectedIdentity:community.current.id,expectedRevision:community.revision});
      assert.equal(stale[0],409);
      await account.click();
      await page.locator('.identity-menu [data-identity="community"]').click();
      await page.waitForFunction(()=>document.querySelector('.account summary').getAttribute('aria-label')==='社区身份');
      assert.deepEqual(await titles(),personalized);
      await page.evaluate(()=>sessionStorage.clear());
      await page.reload();
      await page.locator('#feed .post').first().waitFor();
      assert.deepEqual(await titles(),personalized);
      assert.equal((await api(page,'posts/'+note))[1].saved,true);

      const paperOpen=waitVisit('PAPER_OPEN');
      await page.locator('.feed-paper-link').first().click();
      await paperOpen;
      await page.getByRole('button',{name:'收藏论文',exact:true}).click();
      await page.getByRole('button',{name:'取消收藏论文',exact:true}).waitFor();
      assert.equal((await api(page,'papers?tab=saved'))[1][0].id,fixture.paper);
      if(width===390) {
        const discussion=waitVisit('PAPER_DISCUSSION');
        await page.locator('#paper-discussion').scrollIntoViewIfNeeded();
        await discussion;
      }
      await page.goto(home);
      await page.locator('.discovery-demo-links a[href*="profile="]').first().click();
      await page.locator('[data-discovery-action=follows]').click();
      await page.locator('[data-discovery-action=follows][aria-pressed=true]').waitFor();
      await page.goto(home);
      await page.locator('#feed .post').first().waitFor();
      await Promise.all([page.waitForResponse(r=>r.url().includes('posts?tab=following')),
        page.locator('[data-tab=following]').click()]);
      const followed=(await api(page,'posts?tab=following'))[1];
      assert.ok(followed.length);
      assert.deepEqual(await titles(),followed.map(post=>post.title));
      if(width===1440) {
        const catalog = new URL('/search.html',base);
        catalog.search = new URLSearchParams({lang:'zh-Hans',library:'papers',type:'papers',
          journal:'Nature',year:'2026',issue:JSON.stringify(['659','8141','2026']),
          paper:'10.1038/s41586-026-11268-y'});
        const catalogOpen=waitVisit('PAPER_OPEN');
        await page.goto(catalog.href);
        await catalogOpen;
        await page.getByRole('button',{name:'收藏论文',exact:true}).click();
        await page.getByRole('button',{name:'取消收藏论文',exact:true}).waitFor();
        const paper=(await api(page,'papers?tab=saved'))[1].find(item=>item.doi==='10.1038/s41586-026-11268-y');
        assert.equal(paper.journal,'Nature');
        assert.ok((await api(page,'discovery'))[1].papers.some(paper=>paper.journal==='Nature'));
      }
      assert.deepEqual(errors,[]);
      console.log(width+'px passed: same navigation, original grid, database feed, identity isolation, persistence, linked papers and follows');
      await context.close();
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
