import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

const browser = await chromium.launch({channel:'chrome'});
try {
  for (const port of [3104,3103]) {
    const mobile = port === 3104;
    const baseURL = 'http://127.0.0.1:' + port;
    const options = {baseURL,viewport:mobile ? {width:390,height:844} : {width:1440,height:900}};
    const sender = await browser.newContext(options);
    const recipient = await browser.newContext(options);
    try {
      for (const context of [sender,recipient]) {
        const response = await context.request.post('/preview-api/session',{headers:{Origin:baseURL},data:{}});
        assert.ok(response.ok());
      }
      const {profile} = await (await recipient.request.get('/preview-api/me/profile')).json();
      const {paper} = await (await sender.request.get('/preview-api/fixtures')).json();
      const page = await sender.newPage();
      const inbox = await recipient.newPage();
      async function checkProfile(link) {
        assert.equal(await link.innerText(),'@'+profile.name);
        await link.click();
        await inbox.waitForURL(url=>url.searchParams.get('profile')===profile.id);
        await inbox.getByRole('heading',{name:profile.name,exact:true}).first().waitFor();
      }
      await page.goto('/compose.html?layout=board-grid&lang=zh-Hans');
      await page.locator('#post-title').fill('提及主页跳转回归测试');
      await page.locator('#draft').fill('邀请 @'+profile.number);
      await page.locator('.mention-choice').filter({hasText:profile.number}).click();
      await page.locator('#post-discipline').selectOption({index:1});
      const published = page.waitForResponse(r=>r.url().endsWith('/posts/save') && r.request().method()==='POST');
      await page.locator('.preview-compose [type=submit]').click();
      const savedPost=await published;
      assert.ok(savedPost.ok());
      await page.waitForURL(url=>url.pathname==='/post.html' && url.searchParams.has('id'));
      const postId=new URL(page.url()).searchParams.get('id');
      console.log('Published test post',port,postId);
      await inbox.goto('/messages.html?layout=board-grid&lang=zh-Hans&inbox=activity');
      await inbox.locator('.message-row:visible').filter({hasText:'在帖子中提到了你'}).first().click();
      await checkProfile(inbox.locator('.detail-body .inline-mention'));
      for (const [kind,path] of [['post','/post.html?id='+postId],['paper','/search.html?type=papers&paper='+paper]]) {
        await page.goto(path+'&layout=board-grid&lang=zh-Hans');
        if (mobile && kind==='post') await page.locator('[data-compose-comment]').first().click();
        const form = page.locator('.content-discussion-form:visible').first();
        const input = form.locator('textarea');
        await input.fill('@');
        const choices = form.locator('.mention-choice');
        await choices.first().waitFor();
        const panel = await form.locator('.comment-mentions').boundingBox();
        assert.ok(panel.y+panel.height <= (await input.boundingBox()).y+1);
        await input.fill('@'+profile.name.slice(0,2));
        await choices.filter({hasText:profile.name}).first().waitFor();
        await input.fill('@'+profile.number.slice(0,-2));
        await choices.filter({hasText:profile.number}).click();
        const mention = (await input.inputValue()).trim();
        assert.ok(mention.includes(profile.number));
        const body = mention+' '+mention+' 请看看这里的讨论。';
        await input.fill(body);
        const saved = page.waitForResponse(r=>r.request().method()==='POST' && r.url().includes('/comment'));
        await form.locator('[type=submit]').click();
        const response = await saved;
        assert.ok(response.ok(),await response.text());
        const activity = await (await recipient.request.get('/preview-api/messages/activity')).json();
        const notices = activity.results.filter(row=>row.mentioned && row.body===body && (kind==='paper'?row.paperId:row.postId));
        assert.equal(notices.length,1,JSON.stringify({body,receipt:await response.json(),activity:activity.results.slice(0,2)}));
        const id = notices[0].id;
        await inbox.goto('/messages.html?layout=board-grid&lang=zh-Hans&inbox=activity');
        const link = inbox.locator('a:visible[href*="#comment-'+id+'"]').first();
        assert.match(await link.innerText(),/提到了你/);
        await link.click();
        const target = inbox.locator('[id="comment-'+id+'"]');
        await target.waitFor();
        assert.ok(!(await target.innerText()).includes(profile.number));
        assert.equal(new URL(inbox.url()).hash,'#comment-'+id);
        await checkProfile(target.locator('a.inline-mention').first());
        console.log('PASS',port,kind,id,'suggestions, selection, delivery, deduplication, exact destination');
      }
    } finally { await recipient.close(); await sender.close(); }
  }
} finally { await browser.close(); }
