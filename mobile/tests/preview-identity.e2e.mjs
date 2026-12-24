import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

// Run against both local preview services with a fresh, isolated browser profile.
const browser = await chromium.launch({channel:'chrome'});
const context = await browser.newContext();
const desktop = 'http://127.0.0.1:3103';
const mobile = 'http://127.0.0.1:3104';
const switches = [];
const sessionStarts = [];
context.on('request', request => {
  if (new URL(request.url()).pathname === '/preview-api/session') sessionStarts.push(request.url());
  if (new URL(request.url()).pathname === '/preview-api/identity/switch') switches.push(request.url());
});

async function identity(origin) {
  const response = await context.request.get(origin + '/preview-api/identity');
  assert.equal(response.status(),200);
  const {current,revision} = await response.json();
  return {id:current.id,kind:current.kind,revision};
}

try {
  const phone = await context.newPage();
  await phone.setViewportSize({width:390,height:844});
  const me = '/me.html?layout=board-grid&lang=zh-Hans';
  await phone.goto(mobile + me);
  await phone.locator('.account[data-active-identity=community]').waitFor();
  await phone.locator('.top .account summary').click();
  await phone.locator('.identity-menu button[data-identity=academic]').click();
  await phone.locator('.account[data-active-identity=academic]').waitFor();
  const expected = await identity(mobile);
  assert.equal(expected.kind,'ACADEMIC');

  const desk = await context.newPage();
  const secondTab = await context.newPage();
  await Promise.all([desk,secondTab].map(async page => {
    await page.goto(desktop + me);
    await page.locator('.account[data-active-identity=community]').waitFor();
  }));
  await secondTab.close();
  assert.equal(sessionStarts.filter(url => url === desktop + '/preview-api/session').length,1);
  await desk.locator('.top .account summary').click();
  await desk.locator('.identity-menu button[data-identity=academic]').click();
  await desk.locator('.account[data-active-identity=academic]').waitFor();
  const deskIdentity = await identity(desktop);
  assert.equal(deskIdentity.kind,'ACADEMIC');
  assert.deepEqual(await identity(mobile),expected);

  for (const [page,origin,state] of [[phone,mobile,expected],[desk,desktop,deskIdentity]]) {
    await page.locator('.profile-gear').click();
    await page.locator('.settings-row[href*="panel=account"]').click();
    await page.locator('.settings-identity dd').getByText(state.kind === 'ACADEMIC' ? '学术身份' : '社区身份',{exact:false}).waitFor();
    await page.locator('.settings-back').click();
    await page.locator('.settings-row[href*="panel=account"]').waitFor();
    await page.locator('.settings-back').click();
    await page.locator('.profile-gear').waitFor();
    assert.deepEqual(await identity(origin),state);
  }

  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await phone.route('**/preview-api/identity',async route => { await pending; await route.continue(); });
  await phone.reload({waitUntil:'domcontentloaded'});
  assert.equal(await phone.locator('.account').isVisible(),false,'Unconfirmed identity must never be painted');
  release();
  await phone.locator('.account[data-active-identity=academic]').waitFor();
  await phone.unroute('**/preview-api/identity');
  assert.deepEqual(await identity(mobile),expected);
  assert.deepEqual(switches,[mobile,desktop].map(origin => origin + '/preview-api/identity/switch'));

  // Emulate loss of the mobile session credential. Ordinary navigation must not mint another account.
  const mobileToken = (await context.cookies()).find(c => c.name.startsWith('joincept-preview-3104-better-auth.session_token'));
  assert(mobileToken);
  const legacy = await browser.newContext();
  try {
    await legacy.addCookies([{...mobileToken,name:mobileToken.name.replace('3104-','')}]);
    const restored = await legacy.request.get(mobile + '/preview-api/identity');
    assert.equal((await restored.json()).current.id,expected.id);
    assert((await legacy.cookies()).some(cookie => cookie.name === mobileToken.name));
    const foreign = await legacy.request.post(desktop + '/preview-api/session',{headers:{Origin:desktop},data:{}});
    assert.equal(foreign.status(),403,'A foreign legacy cookie must not silently start a new session');
  } finally { await legacy.close(); }
  await context.clearCookies({name:mobileToken.name});
  // Even if both the cookie and its server-side marker disappear, this browser remembers its session.
  await context.clearCookies({name:'joincept-preview-3104-signed-out'});
  const sessionsBeforeRecovery = sessionStarts.length;
  const recovery = phone.waitForURL(url => url.searchParams.get('panel') === 'signedOut');
  await phone.goto(mobile + me);
  await recovery;
  assert.equal((await context.request.get(mobile + '/preview-api/identity')).status(),401);
  assert.deepEqual(await identity(desktop),deskIdentity);
  assert.equal(sessionStarts.length,sessionsBeforeRecovery);
  console.log('PASS explicit switch, cross-port isolation, settings round trips, delayed load and expired session');
} finally {
  await browser.close();
}
