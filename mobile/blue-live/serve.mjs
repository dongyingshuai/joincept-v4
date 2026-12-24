import { localStorageEnv } from '../scripts/local-storage.mjs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer as tcpServer } from 'node:net';
import { createServer, request as forward } from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { setTimeout } from 'node:timers/promises';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import { installMentions, mentionPeople } from './comment-mentions.mjs';
import sharp from 'sharp';
import { catalogResolver } from './catalog.mjs';

const root = new URL('.', import.meta.url);
const original = resolve(process.env.JOINCEPT_PREVIEW_ASSETS ?? fileURLToPath(new URL('../live-assets/', root)));
const host = '127.0.0.1';
const port = Number(process.env.JOINCEPT_PREVIEW_PORT ?? 3103);
const origin = `http://${host}:${port}`;
const isolated = new URL('database/', root);
await mkdir(isolated, { recursive:true, mode:0o700 });
const settingsPath = new URL('local.json', isolated);
let settings;
try {
  settings = JSON.parse(await readFile(settingsPath, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  settings = {password:randomBytes(24).toString('hex'), secret:randomBytes(32).toString('hex')};
  await writeFile(settingsPath, JSON.stringify(settings), {mode:0o600, flag:'wx'});
}
async function freePort() {
  const socket = tcpServer().listen(0, host);
  await once(socket, 'listening');
  const {port} = socket.address();
  await new Promise(resolve => socket.close(resolve));
  return port;
}
const databasePort = await freePort();
const appPort = await freePort();
const databaseUrl = `postgresql://joincept_preview:${settings.password}@${host}:${databasePort}/joincept_live`;
const appEnv = {...localStorageEnv, PATH:process.env.PATH ?? '/usr/bin:/bin', DATABASE_URL:databaseUrl, APP_URL:origin,
  BETTER_AUTH_SECRET:settings.secret, ACADEMIC_LOCAL_TEST:'1', NEXT_TELEMETRY_DISABLED:'1',
  JOINCEPT_GEO_TOKEN:randomBytes(32).toString('hex'), JOINCEPT_NEXT_DIST:'.next-mobile-forward'};
const database = new EmbeddedPostgres({databaseDir:fileURLToPath(new URL('data/',isolated)), user:'joincept_preview',
  password:settings.password, port:databasePort, persistent:true, authMethod:'scram-sha-256',
  postgresFlags:['-c', 'listen_addresses=127.0.0.1', '-c', 'unix_socket_directories=' + localStorageEnv.TMPDIR], onLog:() => {}});
function run(args) {
  return spawn(process.execPath, args, {env:appEnv, stdio:'inherit'});
}
async function api(path, body, cookie) {
  const response = await fetch(`http://${host}:${appPort}` + path, {
    method:body ? 'POST' : 'GET', headers:{origin, ...(body && {'Content-Type':'application/json'}), ...(cookie && {cookie})},
    body:body && JSON.stringify(body), signal:AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`${path} returned ${response.status}`);
  return response;
}
async function createAccount() {
  const token = await api('/api/auth/sign-up/email', {
    email: `preview-${randomUUID()}@joincept.example.test`,
    name:'众音本地预览', password:randomBytes(24).toString('hex')
  });
  return token.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
}
async function fillProfile(cookie, kind, name) {
  const context = async () => (await api('/api/v1/identity', null, cookie)).json();
  const submit = (command, ctx, data) => api('/api/v1/' + command, {
    ...data, expectedIdentity:ctx.current.id, expectedRevision:ctx.revision,
  }, cookie);
  let ctx = await context();
  if (ctx.current.kind !== kind) {
    await submit('identity/switch', ctx, {kind});
    ctx = await context();
  }
  await submit('profiles/edit', ctx, {name, bio:'众音本地预览的演示资料。'});
  return ctx.current.id;
}

const postAssets = {
  field:['城市观测记','COMMUNITY','field-cover.webp'],
  question:['梁清禾','ACADEMIC','sampling-log-portrait.webp'],
  paper:['周越','ACADEMIC'],
  chart:['林知遥','ACADEMIC','observation-chart.png'],
  note:['实验室窗边','COMMUNITY'],
  'field-log':['田野手记','COMMUNITY','field-log.webp'],
  calibration:['林知遥','ACADEMIC'],
  protocol:['实验室窗边','COMMUNITY'],
  pump:['周越','ACADEMIC'],
  diagram:['流程边记','COMMUNITY'],
};
const order = ['field','question','note','calibration','field-log','protocol','paper','chart','pump','diagram'];
const resourcesPath = new URL('fixtures.json',isolated);
async function seed() {
  try { return JSON.parse(await readFile(resourcesPath, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const dictionary = await readFile(join(original,'translations.js'),'utf8');
  const {phrases, posts} = runInNewContext(dictionary + '\n;({phrases, posts: [...demoPosts, ...extraGridPosts]})', {}, {timeout:800});
  const profiles = new Map();
  for (const [name,kind] of Object.values(postAssets)) {
    if (!profiles.has(name)) profiles.set(name,await fillProfile(await createAccount(),kind,name));
  }
  const client = new pg.Client({connectionString:databaseUrl});
  await client.connect();
  const paperId = randomUUID();
  const manifest = {posts:{}, paper:paperId};
  try {
    await client.query('BEGIN');
    for (const [id,sourceId,title] of [
      [paperId,'sample','Measuring Seasonal Change in Urban Green Space'],
      [randomUUID(),'temperature','Tracking Temperature across Urban Green Spaces'],
      [randomUUID(),'quadrat','Repeat Surveys of Urban Grassland Quadrats']
    ]) {
      await client.query('INSERT INTO "Paper" ("id","source","sourceId","doi","title","journal","publishedOn") VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [id,'LOCAL_PREVIEW',sourceId,sourceId === 'sample' ? '10.55555/academic-test-design' : null,title,'演示期刊 · 城市生态','2026-11-21']);
      await client.query('INSERT INTO "PaperAuthor" ("id","paperId","position","name") VALUES ($1,$2,0,$3)',[randomUUID(),id,'演示作者']);
    }
    for (const [position, key] of order.entries()) {
      const item = posts.find(post=>post.id===key);
      const [name,,photo] = postAssets[key];
      const id = randomUUID();
      manifest.posts[id] = key;
      const created = new Date(Date.UTC(2026,10,21,12) - 60000 * position);
      const title = key === 'note' ? phrases.aiNoteTitle[0] : key === 'protocol' ? phrases.aiProtocolTitle[0] : item.titles[0];
      const body = key === 'paper' ? phrases.longPaperBody[0] : key === 'note' ? phrases.aiNoteBody[0] : item.bodies[0];
      const kind = key === 'paper' ? 'PAPER' : key === 'question' ? 'QUESTION' : 'NOTE';
      await client.query('INSERT INTO "Post" ("id","authorId","title","body","topic","kind","paperId","createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$8)',
        [id,profiles.get(name),title,body,phrases[item.discipline][0],kind,key === 'paper' ? paperId : null,created]);
      if (photo) {
        const bytes = await sharp(join(original,photo)).resize({width:1200,withoutEnlargement:true}).webp().toBuffer();
        await client.query('INSERT INTO "MediaAsset" ("id","postId","bytes") VALUES ($1,$2,$3)',[randomUUID(),id,bytes]);
      }
      if (key === 'question') {
        await client.query('INSERT INTO "PostComment" ("id","postId","authorId","body") VALUES ($1,$2,$3,$4)',
          [randomUUID(),id,profiles.get('田野手记'),phrases.replyBody[0]]);
      }
    }
    await client.query('COMMIT');
    await writeFile(resourcesPath,JSON.stringify(manifest),{mode:0o600});
    return manifest;
  } finally {
    await client.end();
  }
}
// Cookies are shared across loopback ports, but each preview has its own account database.
const cookiePrefix = 'joincept-preview-' + port + '-';
const signedOutCookie = cookiePrefix + 'signed-out';
const signOutFlag = signedOutCookie + '=1';
function sessionState(request) {
  const cookies = (request.headers.cookie ?? '').split(/;\s*/);
  const state = cookies.find(value => value.startsWith(signedOutCookie + '='));
  if (state) return state === signOutFlag ? 'signedOut' : 'known';
  return cookies.includes('joincept-preview-signed-out=1') ? 'signedOut' : 'unknown';
}

function previewCookies(request) {
  const state = sessionState(request);
  if (state === 'signedOut') return '';
  const cookies = (request.headers.cookie ?? '').split(/;\s*/);
  const scoped = cookies.filter(value => value.startsWith(cookiePrefix + 'better-auth.'));
  if (scoped.length || state === 'known') return scoped.map(value => value.slice(cookiePrefix.length)).join('; ');
  return cookies.filter(value => value.startsWith('joincept-preview-better-auth.'))
    .map(value => value.slice('joincept-preview-'.length)).join('; ');
}

function sessionCookies(cookie) {
  return [...cookie.split('; ').map(value => cookiePrefix + value + '; Path=/preview-api; HttpOnly; SameSite=Strict'),
    signedOutCookie + '=0; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000'];
}

function signedOutLocation(url) {
  const language = url.searchParams.get('lang');
  const params = new URLSearchParams({panel:'signedOut'});
  if (['zh-Hans','zh-Hant','en'].includes(language)) params.set('lang',language);
  return '/settings.html?' + params;
}

async function requestObject(request) {
  if (request.headers['content-type'] !== 'application/json') return null;
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > 4096) return null;
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { return null; }
}

async function seedPreviewMessages(pool, fixtures, recipients) {
  const entries = [
    {kind:'COMMUNITY', post:'field', body:'本地演示私信：我把样方记录表整理好了，你有空帮我看看吗？',
      group:'d94900a7-2767-44ed-aef1-7861cbc10001', name:'城市生态观察组', topic:'城市生态', announcement:'十一月样方记录已汇总'},
    {kind:'ACADEMIC', post:'chart', body:'本地演示私信：我们可以一起核对温度计校准记录。',
      group:'d94900a7-2767-44ed-aef1-7861cbc10002', name:'科研方法交流组', topic:'科研方法', announcement:'下周讨论数据缺失标记'},
  ];
  for (const {kind,post,body,group,name,topic,announcement} of entries) {
    const fixtureId = Object.keys(fixtures.posts).find(id => fixtures.posts[id] === post);
    await pool.query(
      'INSERT INTO "Group" (id,"creatorId",name,description,topic,visibility,announcement) ' +
      'SELECT $2,p."authorId",$3,$4,$4,\'PUBLIC\',$5 FROM "Post" p WHERE p.id=$1 ON CONFLICT (id) DO NOTHING',
      [fixtureId,group,name,topic,announcement]);
    await pool.query(
      'INSERT INTO "GroupMembership" ("groupId","identityId",status,role) ' +
      'SELECT id,"creatorId",\'ACTIVE\',\'OWNER\' FROM "Group" WHERE id=$1 ON CONFLICT ("groupId","identityId") DO NOTHING',
      [group]);
    const coauthorPost = Object.keys(fixtures.posts).find(id => fixtures.posts[id] === (kind === 'ACADEMIC' ? 'question' : 'field-log'));
    await pool.query(
      'INSERT INTO "GroupMembership" ("groupId","identityId",status,role) ' +
      'SELECT $1,p."authorId",\'ACTIVE\',\'MEMBER\' FROM "Post" p WHERE p.id=$2 ON CONFLICT ("groupId","identityId") DO NOTHING',
      [group,coauthorPost]);
    const demoMessages = kind === 'ACADEMIC'
      ? ['明晚想一起核对温度计的校准记录，大家可以把问题先发在这里。','我把不同测点的记录整理好了，要把仪器编号也加进去吗？','要的，换过仪器的测点也注明一下更换日期。','好的，发之前我再核对一遍缺失值。','明天讨论时先看有疑问的那几个测点。']
      : ['周六上午计划复测上次的三个样方，能来的同学说一声。','我可以去，之前那几个样方还是用原来的编号吗？','对，我带样方框和记录表。拍照时把编号也放进画面。','我会把上次的照片带上，方便现场对照。','好，周六九点在公园东门见。'];
    for (const [index, content] of demoMessages.entries()) {
      const key = group.slice(0,-3) + String(index + 100).padStart(3,'0');
      await pool.query(
        'INSERT INTO "GroupChatMessage" ("id","groupId","senderId","body","requestKey","createdAt") ' +
        'SELECT gen_random_uuid()::text,$1,p."authorId",$2,$3,TIMESTAMP \'2026-11-23 06:45:00\' + make_interval(mins => $4) FROM "Post" p WHERE p.id=$5 ' +
        'ON CONFLICT ("groupId","senderId","requestKey") DO UPDATE SET "createdAt" = EXCLUDED."createdAt" ' +
        'WHERE "GroupChatMessage"."createdAt" <> EXCLUDED."createdAt"', [group,content,key,index*3,index % 2 ? coauthorPost : fixtureId]);
    }
    const ids = recipients.filter(recipient => recipient.kind === kind).map(recipient => recipient.id);
    if (!ids.length) continue;
    await pool.query(
      'INSERT INTO "GroupMembership" ("groupId","identityId",status,role) ' +
      'SELECT $1,recipient.id,\'ACTIVE\',\'MEMBER\' FROM unnest($2::text[]) AS recipient(id) ' +
      'ON CONFLICT ("groupId","identityId") DO NOTHING', [group,ids]);
    await pool.query(
      'INSERT INTO "DirectMessage" ("id","senderId","recipientId","body","requestKey","createdAt") ' +
      'SELECT gen_random_uuid()::text, p."authorId", recipient.id, $2, recipient.id, $4::timestamp ' +
      'FROM "Post" p, unnest($3::text[]) AS recipient(id) WHERE p.id=$1 AND p."authorId"<>recipient.id ' +
      'ON CONFLICT ("senderId","requestKey") DO UPDATE SET "createdAt"=EXCLUDED."createdAt" ' +
      'WHERE "DirectMessage"."body"=EXCLUDED."body" AND "DirectMessage"."createdAt"<>EXCLUDED."createdAt"',
      [fixtureId,body,ids,'2026-11-23 06:42:00']);
  }
}

async function startSession(response, pool, fixtures) {
  const cookie = await createAccount();
  const {options} = await (await api('/api/v1/identity',null,cookie)).json();
  const academic = options.find(person => person.kind === 'ACADEMIC').id;
  const community = options.find(person => person.kind === 'COMMUNITY').id;
  const bio = '众音本地预览的演示资料。';
  await pool.query(
    `WITH academic AS (UPDATE "AcademicProfile" SET name=$1,bio=$2 WHERE "identityId"=$3)
     UPDATE "CommunityProfile" SET nickname=$4,bio=$2 WHERE "identityId"=$5`,
    ['学术试读者',bio,academic,'社区试读者',community]);
  await seedPreviewMessages(pool,fixtures,options);
  response.setHeader('Set-Cookie',sessionCookies(cookie));
  reply(response, 201, {ok:true});
}
async function endSession(request, response) {
  const cookie = previewCookies(request);
  if (cookie) await api('/api/auth/sign-out',{},cookie);
  const expired = cookie.split('; ').filter(Boolean).map(value=>
    cookiePrefix + value.split('=')[0] + '=; Path=/preview-api; HttpOnly; SameSite=Strict; Max-Age=0');
  response.setHeader('Set-Cookie',[
    ...expired, signOutFlag + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000',
  ]);
  reply(response,200,{ok:true});
}

function reply(response, status, body) {
  response.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  response.end(JSON.stringify(body));
}
function proxy(request, response, target, path, apiRequest = false) {
  const headers = {host: apiRequest ? `${host}:${port}` : `${host}:${target}`};
  if (apiRequest) {
    if (request.headers.origin) headers.origin = request.headers.origin;
    if (request.headers['content-type']) headers['content-type'] = request.headers['content-type'];
    if (request.headers['content-length']) headers['content-length'] = request.headers['content-length'];
    // This preview binds to loopback. Use the peer address, ignoring client-supplied forwarding headers.
    if (['127.0.0.1','::1','::ffff:127.0.0.1'].includes(request.socket.remoteAddress)) {
      headers['x-joincept-geo-token'] = appEnv.JOINCEPT_GEO_TOKEN;
      headers['x-joincept-geo-region'] = 'LOCAL';
    }
    headers.cookie = previewCookies(request);
  }
  const outgoing = forward({hostname:host,port:target,path,method:request.method,headers}, incoming => {
    const forwarded = {...incoming.headers};
    delete forwarded['set-cookie'];
    if (path === '/api/v1/identity' && incoming.statusCode === 200 && headers.cookie && sessionState(request) === 'unknown') {
      forwarded['set-cookie'] = sessionCookies(headers.cookie);
    }
    delete forwarded.connection;
    if (apiRequest) forwarded['cache-control'] = 'private, no-store';
    response.writeHead(incoming.statusCode,forwarded);
    incoming.pipe(response);
  });
  outgoing.on('error',()=> {
    if (!response.headersSent) reply(response,502,{error:'preview_unavailable'});
    else response.destroy();
  });
  request.pipe(outgoing);
}

const fixtureTypes = {'.js':'text/javascript','.html':'text/html'};
const assetTypes = {...fixtureTypes, '.css':'text/css', '.json':'application/json',
  '.gz':'application/gzip', '.webp':'image/webp', '.png':'image/png', '.txt':'text/plain'};
const pages = new Set(['index.html','post.html','search.html','me.html','messages.html','compose.html']);
const readPatterns = /^(?:identity|discovery|notifications\/preferences|messages(?:\/(?:search|preferences|[a-f0-9-]{36}(?:\/(?:settings|matches))?))?|inbox\/invitations|groups(?:\/[a-f0-9-]{36}(?:\/chat)?)?|me\/(?:profile|search)|posts(?:\/[a-f0-9-]{36})?|papers(?:\/[a-f0-9-]{36}(?:\/discussion)?)?|profiles\/connection-privacy|profiles\/[a-f0-9-]{36}(?:\/(?:social|papers|cover|content))?|search\/users|media\/[a-f0-9-]{36})$/;
const writePaths = new Set(['identity/switch','discovery/visit','discovery/preference','notifications/preferences','posts/save','comments/like','posts/like','posts/bookmark','posts/comment','papers/bookmark','papers/like','papers/comment','profiles/edit','profiles/follow','profiles/connection-privacy','messages/preferences','messages/send','messages/conversation','messages/clear','reports/create','groups/create','groups/edit','groups/join','groups/leave','groups/posts','groups/chat','groups/chat-settings','groups/invite','groups/members/manage']);
let app;
let server;
let started = false;
let catalogPool;
try {
  const firstRun = await readFile(new URL('data/PG_VERSION', isolated)).then(()=>false, error => {
    if (error.code !== 'ENOENT') throw error;
    return true;
  });
  if (firstRun) await database.initialise();
  await database.start();
  started = true;
  if (firstRun) await database.createDatabase('joincept_live');
  const [status] = await once(run(['node_modules/prisma/build/index.js','migrate','deploy']),'exit');
  if (status !== 0) throw new Error('Migration failed');
  app = run(['node_modules/next/dist/bin/next','start','-H',host,'-p',String(appPort)]);
  const appEnded = once(app,'exit');
  for (let attempt=0;;attempt++) {
    const ready = await api('/api/ready').catch(()=>null);
    if (ready) break;
    if (attempt >= 70 || app.exitCode !== null) throw new Error('Recommendation service did not start');
    await setTimeout(200);
  }
  const fixtures = await seed();
  catalogPool = new pg.Pool({connectionString:databaseUrl,max:4});
  await installMentions(catalogPool);
  const fixtureAuthors = await catalogPool.query('SELECT id,"authorId" FROM "Post" WHERE id=ANY($1::text[])',[Object.keys(fixtures.posts)]);
  fixtures.authorFixtures = Object.fromEntries(fixtureAuthors.rows.map(post => [post.authorId,fixtures.posts[post.id]]));
  fixtures.inboxExamples = JSON.parse(await readFile(new URL('inbox-examples.json',root),'utf8'));
  const postIds = new Map(Object.entries(fixtures.posts).map(([id,key]) => [key,id]));
  // Keep all three fieldwork photos on the same seeded post in existing and new previews.
  await catalogPool.query(
    `INSERT INTO "PostAttachment" (id,"postId",position,bytes)
     SELECT gen_random_uuid()::text,$1,photo.position,media.bytes
     FROM (VALUES ($2::text,1),($3::text,2)) AS photo(id,position)
     JOIN "MediaAsset" media ON media."postId"=photo.id
     JOIN "Post" original ON original.id=$1
     ON CONFLICT ("postId",position) DO NOTHING`,
    [postIds.get('field'),postIds.get('field-log'),postIds.get('question')]);
  const insertSampleComment = (id,post,authorPost,parent,body) => catalogPool.query(
    'INSERT INTO "PostComment" (id,"postId","authorId","parentId",body) ' +
    'SELECT $1,$2,"authorId",$4,$5 FROM "Post" WHERE id=$3 ON CONFLICT (id) DO NOTHING',
    [id,postIds.get(post),postIds.get(authorPost),parent,body]);
  for (const example of Object.values(fixtures.inboxExamples).flat()) {
    if (example.parentId) await insertSampleComment(example.parentId,example.post,example.post,null,example.quote[0]);
    await insertSampleComment(example.id,example.post,example.person,example.parentId ?? null,example.text[0]);
  }
  // Extend the inbox examples into conversations on the original posts.
  const [fieldQuestion, photoReply] = fixtures.inboxExamples.community;
  const fieldAnswer = '4996bdf1-3a80-43dd-860e-923512a0d2f1';
  const photoQuestion = '0db7c99f-f896-457e-bbbb-7a4f97277987';
  const examples = [
    [fieldAnswer,'field','field',fieldQuestion.id,'对。每次都把样方框的北边放在照片上方，回来对照时就不会弄反。'],
    ['ac590d32-a926-4e84-abe3-b056106d28c3','field','question',fieldAnswer,'明白了，我也把朝向加到下周的记录表里。'],
    ['80ff8fc7-7720-4949-a7eb-2cdd452721d3','field','field-log',fieldQuestion.id,'我们还会在框外放一张编号卡，拍完直接按编号整理。'],
    ['9304549a-3bb6-46ff-b612-eb40e19dddd8','field','chart',null,'边缘和内部的样方隔多远？想看看树荫会不会影响两组的差异。'],
    ['b85cc2ad-de3c-4772-aa7c-11aa44775efd','field','field','9304549a-3bb6-46ff-b612-eb40e19dddd8','最近的一对相隔五米。我们也记录了每个样方当天的遮阴情况。'],
    ['7e66bedd-f7d7-4880-b278-5a6142519335','field-log','question',photoReply.id,'如果标记被草盖住了，还能对上位置吗？'],
    ['26dbed68-b36e-4b7a-8483-807fe45310d8','field-log','field',photoReply.id,'第一次还会拍一张远景，把旁边的树和路沿一起拍进去。'],
    [photoQuestion,'field-log','chart',null,'同一块样方隔周复拍，照片文件名怎么写才好找？'],
    ['32d7a66e-a495-4b68-8dbd-8bb564a18e81','field-log','field-log',photoQuestion,'样方编号、日期、方向，用短横线连起来。一个样方在文件夹里就能按日期排好。'],
  ];
  for (const args of examples) await insertSampleComment(...args);
  // Both inbox examples link to public fixture comments and real reactions.
  const paperComment = 'c35e3164-c57a-4058-b918-539aa599dd08';
  const paperBody = '样方之间的距离是否也纳入了季节变化的分析？';
  await catalogPool.query(
    `INSERT INTO "PaperComment" (id,"paperId","authorId","requestKey",body,category)
     SELECT $1,$2,"authorId",$1,$3,'METHOD' FROM "Post" WHERE id=$4 ON CONFLICT (id) DO NOTHING`,
    [paperComment,fixtures.paper,paperBody,postIds.get('field')]);
  const replyExample = examples.find(([id])=>id==='ac590d32-a926-4e84-abe3-b056106d28c3');
  for (const [table,commentId,person] of [
    ['PostCommentLike',replyExample[0],'field'],['PaperCommentLike',paperComment,'question'],
  ]) {
    await catalogPool.query(`INSERT INTO "${table}" ("actorId","commentId")
      SELECT "authorId",$1 FROM "Post" WHERE id=$2 ON CONFLICT DO NOTHING`,[commentId,postIds.get(person)]);
  }
  fixtures.commentLikeExamples = [
    {postId:postIds.get('field'),commentId:replyExample[0],parentId:replyExample[3],body:replyExample[4],person:'field'},
    {paperId:fixtures.paper,commentId:paperComment,body:paperBody,person:'question'},
  ];

  const viewers = await catalogPool.query(
    'SELECT i.id,i.kind FROM "Identity" i JOIN "Account" a ON a.id=i."accountId" ' +
    'LEFT JOIN "CommunityProfile" c ON c."identityId"=i.id LEFT JOIN "AcademicProfile" p ON p."identityId"=i.id ' +
    'WHERE a.email LIKE $1 AND (c.nickname=$2 OR p.name=$3 OR EXISTS ' +
    '(SELECT 1 FROM "DirectMessage" d WHERE d."recipientId"=i.id AND d."requestKey"=i.id))',
    ['preview-%@joincept.example.test','社区试读者','学术试读者']);
  await seedPreviewMessages(catalogPool,fixtures,viewers.rows);
  const coverSeedMarker = new URL('sample-profile-covers-applied',isolated);
  const hasSampleCovers = await readFile(coverSeedMarker).then(()=>true,error=>{
    if (error.code !== 'ENOENT') throw error;
    return false;
  });
  if (!hasSampleCovers) {
    for (const [post,cover] of [['field','cover-community.webp'],['chart','cover-academic.webp']]) {
      const postId = Object.keys(fixtures.posts).find(id=>fixtures.posts[id] === post);
      const image = await readFile(join(original,cover));
      await catalogPool.query('UPDATE "Identity" i SET "previewCover"=$1 FROM "Post" p ' +
        'WHERE p.id=$2 AND i.id=p."authorId" AND i."previewCover" IS NULL',[image,postId]);
    }
    await writeFile(coverSeedMarker,'applied',{mode:0o600});
  }
  const demoAcademic = Object.keys(fixtures.posts).find(id=>fixtures.posts[id] === 'paper');
  const {rows:[demoPublication]} = await catalogPool.query(
    'INSERT INTO "Paper" (id,source,"sourceId",title,journal,"publishedOn") ' +
    'VALUES ($1,\'LOCAL_PREVIEW\',\'profile-quadrat-protocol\',$2,$3,\'2026-10-12\') ' +
    'ON CONFLICT (source,"sourceId") DO UPDATE SET title=EXCLUDED.title RETURNING id',
    [randomUUID(),'A Field Protocol for Repeatable Urban Quadrat Surveys','城市生态方法 · 演示期刊']);
  const {rows:[demoAuthor]} = await catalogPool.query(
    'INSERT INTO "PaperAuthor" (id,"paperId",position,name) VALUES ($1,$2,0,$3) ' +
    'ON CONFLICT ("paperId",position) DO UPDATE SET name=EXCLUDED.name RETURNING id',[randomUUID(),demoPublication.id,'周越']);
  await catalogPool.query(
    'INSERT INTO "PaperClaim" (id,"paperId","paperAuthorId","identityId","applicantName",evidence,status,"updatedAt","reviewedAt") ' +
    'SELECT $1,$2,$3,p."authorId",$4,$5,\'APPROVED\',NOW(),NOW() FROM "Post" p WHERE p.id=$6 ' +
    'ON CONFLICT ("paperId","identityId") DO NOTHING',
    [randomUUID(),demoPublication.id,demoAuthor.id,'周越','本地预览示例',demoAcademic]);
  const introMarker = new URL('sample-dm-intros-applied',isolated);
  const introPrepared = await readFile(introMarker).then(()=>true,error=>{
    if (error.code !== 'ENOENT') throw error;
    return false;
  });
  if (!introPrepared) {
    await catalogPool.query(
      `UPDATE "Identity" SET "directMessagePolicy"='ANYONE'
       WHERE "directMessagePolicy"='FOLLOWERS' AND id IN
         (SELECT "authorId" FROM "Post" WHERE id=ANY($1::text[]))`,
      [Object.keys(fixtures.posts)]);
    await writeFile(introMarker,'applied',{mode:0o600});
  }
  const resolveCatalogPaper = catalogResolver(original,catalogPool,fixtures.paper);
  server = createServer(async (request,response) => {
    try {
      if (request.headers.host !== `${host}:${port}`) return reply(response,400,{error:'host'});
      const url = new URL(request.url,origin);
      if (url.origin !== origin) return reply(response,400,{error:'origin'});
      const signedOut = sessionState(request) === 'signedOut';
      if (request.method === 'GET' && url.pathname === '/mention-profile') {
        const number = (url.searchParams.get('number') || '').toUpperCase();
        if (!/^J[0-9A-F]{13}$/.test(number)) return reply(response,404,{error:'missing'});
        const {rows} = await catalogPool.query('SELECT id FROM "Identity" WHERE "publicNumber"=$1',[number]);
        if (!rows.length) return reply(response,404,{error:'missing'});
        const params = new URLSearchParams({profile:rows[0].id,layout:'board-grid',lang:url.searchParams.get('lang') || 'zh-Hans'});
        response.writeHead(302,{Location:'/search.html?' + params,'Cache-Control':'no-store'});
        response.end();
        return;
      }
      if (url.pathname.startsWith('/preview-api/')) {
        const resource = url.pathname.slice('/preview-api/'.length);
        if (request.method === 'POST' && request.headers.origin !== origin) return reply(response,403,{error:'origin'});
        if (request.method === 'POST' && resource === 'session/logout') return await endSession(request,response);
        if (request.method === 'POST' && resource === 'session') {
          const explicit = (await requestObject(request))?.startPreview === true;
          const cookie = previewCookies(request);
          if (cookie) {
            const existing = await fetch(`http://${host}:${appPort}/api/v1/identity`,{headers:{cookie}});
            if (existing.ok) {
              response.setHeader('Set-Cookie',sessionCookies(cookie));
              return reply(response,200,{ok:true});
            }
            if (existing.status !== 401) return reply(response,503,{error:'identity_unavailable'});
          }
          if (!explicit && (cookie || sessionState(request) !== 'unknown')) {
            return reply(response,403,{error:'signed_out'});
          }
          return await startSession(response,catalogPool,fixtures);
        }
        if (request.method === 'GET' && ['mentions/people','me/social-counts','messages/likes','messages/activity','messages/followers'].includes(resource)) {
          const cookie = previewCookies(request);
          const identity = cookie && await api('/api/v1/identity',null,cookie).catch(()=>null);
          if (!identity) return reply(response,401,{error:'login'});
          const {current,revision} = await identity.json();
          if (resource === 'mentions/people') {
            const results = await mentionPeople(catalogPool,current.id,url.searchParams.get('q') || '');
            return reply(response,200,{identityId:current.id,revision,results});
          }
          if (resource === 'messages/followers') {
            const before = url.searchParams.get('before');
            const {rows} = await catalogPool.query(
              `SELECT n.id,n."createdAt",json_build_object(
                  'id',i.id,'name',COALESCE(a.name,c.nickname,'—'),'avatarId',m.id) AS person
               FROM "Notification" n JOIN "Identity" i ON n."targetPath"='/profiles/' || i.id
               LEFT JOIN "AcademicProfile" a ON a."identityId"=i.id
               LEFT JOIN "CommunityProfile" c ON c."identityId"=i.id
               LEFT JOIN "MediaAsset" m ON m."profileId"=i.id
               WHERE n."recipientId"=$1 AND n.kind='FOLLOW' AND n."deliveredAt" IS NOT NULL AND n."skippedAt" IS NULL
                 AND ($2::text IS NULL OR (n."createdAt",n.id)<(
                   SELECT prev."createdAt",prev.id FROM "Notification" prev
                   WHERE prev.id=$2 AND prev."recipientId"=$1 AND prev.kind='FOLLOW'))
               ORDER BY n."createdAt" DESC,n.id DESC LIMIT 31`, [current.id,before]);
            const results = rows.slice(0,30);
            return reply(response,200,{identityId:current.id,revision,results,next:rows.length>30 ? results[29].id : null});
          }
          if (resource === 'messages/activity') {
            const {rows:results} = await catalogPool.query(
              `SELECT COALESCE(pc.id,sc.id) AS id,false AS "postMention",n."createdAt",n.mentioned,pc."postId",sc."paperId",
                      COALESCE(pc."parentId",sc."parentId") AS "parentId", COALESCE(pc.body,sc.body) AS body,
                      json_build_object('id',i.id,'name',COALESCE(a.name,c.nickname,'—'),'avatarId',m.id) AS person
               FROM "Notification" n
               LEFT JOIN "PostComment" pc ON pc.id=n."postCommentId" AND pc.state='VISIBLE'
               LEFT JOIN "Post" p ON p.id=pc."postId" AND p.state='VISIBLE'
               LEFT JOIN "PaperComment" sc ON sc.id=n."paperCommentId" AND sc."paperId"=n."paperId" AND sc.state='VISIBLE'
               JOIN "Identity" i ON i.id=COALESCE(pc."authorId",sc."authorId")
               LEFT JOIN "AcademicProfile" a ON a."identityId"=i.id
               LEFT JOIN "CommunityProfile" c ON c."identityId"=i.id
               LEFT JOIN "MediaAsset" m ON m."profileId"=i.id
               WHERE n."recipientId"=$1 AND n."deliveredAt" IS NOT NULL AND n."skippedAt" IS NULL
                 AND ((n.kind='POST_REPLY' AND p.id IS NOT NULL)
                   OR (n.kind IN ('PAPER_REPLY','PAPER_COMMENT') AND sc.id IS NOT NULL))
               UNION ALL
               SELECT p.id,true,pm."createdAt",true,p.id,NULL,NULL,p.body,
                      json_build_object('id',i.id,'name',COALESCE(a.name,c.nickname,'—'),'avatarId',m.id)
               FROM "PreviewPostMention" pm JOIN "Post" p ON p.id=pm."postId" AND p.state='VISIBLE'
               JOIN "Identity" i ON i.id=p."authorId"
               LEFT JOIN "AcademicProfile" a ON a."identityId"=i.id
               LEFT JOIN "CommunityProfile" c ON c."identityId"=i.id
               LEFT JOIN "MediaAsset" m ON m."profileId"=i.id
               WHERE pm."recipientId"=$1
               ORDER BY "createdAt" DESC,id DESC LIMIT 80`, [current.id]);
            return reply(response,200,{identityId:current.id,revision,results});
          }
          if (resource === 'messages/likes') {
            const {rows:results} = await catalogPool.query(
              `SELECT l."postId", l."paperId", l."commentId", l."parentId", l.title, l.body, l."createdAt",
                   json_build_object('id',l."actorId",'name',COALESCE(a.name,c.nickname,'—'),'avatarId',m.id) AS person
               FROM "ReceivedContentLike" l
               LEFT JOIN "AcademicProfile" a ON a."identityId"=l."actorId"
               LEFT JOIN "CommunityProfile" c ON c."identityId"=l."actorId"
               LEFT JOIN "MediaAsset" m ON m."profileId"=l."actorId"
               WHERE l."recipientId"=$1
               ORDER BY l."createdAt" DESC NULLS LAST, COALESCE(l."commentId",l."postId"), l."actorId" LIMIT 80`, [current.id]);
            return reply(response,200,{identityId:current.id,revision,results});
          }
          const {rows:[counts]} = await catalogPool.query(
            'SELECT (SELECT count(*)::int FROM "Follow" WHERE "followerId"=$1) AS following, ' +
            '(SELECT count(*)::int FROM "Follow" WHERE "followingId"=$1) AS followers, ' +
            '(SELECT count(*)::int FROM "Post" WHERE "authorId"=$1 AND state=\'VISIBLE\') AS posts, ' +
            '(SELECT count(*)::int FROM "ReceivedContentLike" WHERE "recipientId"=$1) AS likes', [current.id]);
          return reply(response,200,{identityId:current.id,revision,...counts});
        }
        if (resource === 'catalog-paper' && request.method === 'POST') {
          const cookie = previewCookies(request);
          const identity = cookie && await api('/api/v1/identity',null,cookie).catch(()=>null);
          if (!identity) return reply(response,401,{error:'login'});
          const body = await requestObject(request);
          if (!body) return reply(response,400,{error:'input'});
          const id = await resolveCatalogPaper(body.doi,body.journal,body.year,body.key);
          if (!id) return reply(response,404,{error:'missing'});
          return reply(response,200,{id});
        }
        if (resource === 'fixtures' && request.method === 'GET') return reply(response,200,fixtures);
        if (request.method === 'GET' && readPatterns.test(resource) || request.method === 'POST' && writePaths.has(resource)) {
          return proxy(request,response,appPort,'/api/v1/' + resource + url.search,true);
        }
        return reply(response,404,{error:'missing'});
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') return reply(response,405,{error:'method'});
      const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      const settingsPage = name === 'settings.html';
      const loginPage = settingsPage && url.searchParams.get('panel') === 'signedOut';
      if (signedOut && !loginPage && (settingsPage || pages.has(name))) {
        response.writeHead(302,{Location:signedOutLocation(url),'Cache-Control':'no-store'});
        return response.end();
      }
      if (loginPage && !signedOut && url.searchParams.get('reason') !== 'session') {
        const params = new URLSearchParams({layout:'board-grid'});
        const language = url.searchParams.get('lang');
        if (['zh-Hans','zh-Hant','en'].includes(language)) params.set('lang',language);
        response.writeHead(302,{Location:'/me.html?' + params,'Cache-Control':'no-store'});
        return response.end();
      }
      if (settingsPage || pages.has(name)) {
        let html = await readFile(join(original,name),'utf8');
        if (settingsPage && !loginPage) {
          const shell = await readFile(join(original,'messages.html'),'utf8');
          const header = html.match(/<header class="settings-header">[\s\S]*?<\/header>/)[0];
          const main = '<main id="main" class="settings-view" tabindex="-1">' + header +
            '<div class="settings-main" id="settings-content" aria-labelledby="settings-title"></div></main>';
          html = shell.replace('data-page="messages"','data-page="settings" class="settings-page"')
            .replaceAll(' aria-current="page"','')
            .replace(/<title>[^<]*<\/title>/,'<title>设置 · Joincept</title>')
            .replace(/<main id="main"[\s\S]*?<\/main>/,main)
            .replace('<script src="translations.js','<link rel="stylesheet" href="settings-preview.css"><script src="settings-preview.js" defer></script><script src="translations.js');
        }
        if (html.includes('<!-- mobile-app-header -->')) {
          const detail = await readFile(join(original,'post.html'),'utf8');
          let header = detail.match(/<header class="top">[\s\S]*?<\/header>/)[0];
          if (loginPage) {
            header = header.replace(/<details class="account">[\s\S]*?<\/details>/,'');
            html = html.replace(/<script src="(?:prototype|translations)\.js" defer><\/script>/g,'');
          }
          html = html.replace('<!-- mobile-app-header -->',header.replace('class="top"','class="top mobile-shell-only"'));
        }
        const page = html.replace('</head>', '<link rel="stylesheet" href="private-search.css"></head>')
          .replace('<span>众音<small>Joincept</small></span>',
            '<span><span class="brand-name" lang="zh-Hans">众音</span><small lang="en">Joincept</small></span>')
          .replace(/<script src="prototype\.js[^"]*" defer><\/script>/,
          '<script src="live-discovery.js" defer></script><script src="live-navigation.js" defer></script><script src="preview-social.js" defer></script><script src="comment-mentions.js" defer></script><script src="prototype.js?v=live-discovery" defer></script>');
        response.writeHead(200,{'Content-Type':fixtureTypes['.html']+'; charset=utf-8','Cache-Control':'no-store'});
        return response.end(request.method === 'HEAD' ? undefined : page);
      }
      if (['private-search.css','settings-preview.css'].includes(name)) {
        const style = await readFile(new URL(name,root));
        response.writeHead(200,{'Content-Type':'text/css; charset=utf-8','Cache-Control':'no-store'});
        return response.end(request.method === 'HEAD' ? undefined : style);
      }
      if (['prototype.js','live-discovery.js','live-navigation.js','preview-social.js','comment-mentions.js','settings-preview.js'].includes(name)) {
        const script = await readFile(new URL(name,root));
        response.writeHead(200,{'Content-Type':fixtureTypes['.js']+'; charset=utf-8','Cache-Control':'no-store'});
        return response.end(request.method === 'HEAD' ? undefined : script);
      }
      const assetPath = resolve(original, decodeURIComponent(name));
      const assetType = assetTypes[extname(assetPath)];
      if (!assetPath.startsWith(original + sep) || !assetType) return reply(response,404,{error:'missing'});
      const asset = await readFile(assetPath).catch(error => {
        if (['ENOENT','ENOTDIR','EISDIR'].includes(error.code)) return null;
        throw error;
      });
      if (!asset) return reply(response,404,{error:'missing'});
      response.writeHead(200,{'Content-Type':assetType,'Cache-Control':'no-store'});
      return response.end(request.method === 'HEAD' ? undefined : asset);
    } catch (error) {
      console.error('Local preview:',error.message);
      if (!response.headersSent) reply(response,503,{error:'preview_unavailable'});
    }
  });
  server.listen(port,host);
  await once(server,'listening');
  console.log('Blue Joincept discovery preview ready at ' + origin);
  for (const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>app.kill('SIGTERM'));
  // Let the launcher close Next.js before the database shuts down.
  if (process.send) {
    if (process.connected) process.once('disconnect', () => app.kill('SIGTERM'));
    else app.kill('SIGTERM');
  }
  await appEnded;
} finally {
  server?.close();
  if (app && app.exitCode === null && !app.signalCode) app.kill('SIGTERM');
  await catalogPool?.end();
  if (started) await database.stop();
}
