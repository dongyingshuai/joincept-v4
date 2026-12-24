import { restoreAssets } from './assets/restore.mjs';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const targets = [
  { name: 'desktop', port: Number(process.env.DESKTOP_PORT || 3113), dist: '.next-group-preferences-check', path: '/?layout=board-grid&lang=zh-Hans' },
  { name: 'mobile', port: Number(process.env.MOBILE_PORT || 3114), dist: '.next-mobile-forward', path: '/mobile-preview.html' },
].filter(t => !process.argv[2] || process.argv[2] === t.name);
if (!targets.length) throw new Error('用法为 node preview.mjs [desktop|mobile]');
if (!process.versions.node.startsWith('24.')) throw new Error('本项目需要 Node.js 24。');
if (new Set(targets.map(t => t.port)).size !== targets.length) throw new Error('两端请使用不同的端口。');

for (const t of targets) {
  if (!Number.isInteger(t.port) || t.port < 1 || t.port > 65535) throw new Error('端口应在 1 至 65535 之间。');
  await new Promise((resolve, reject) => {
    const s = createServer();
    s.on('error', e => reject(new Error(t.name + ' 端口 ' + t.port + ' 无法使用，请检查现有预览或另选端口。', {cause: e})));
    s.listen(t.port, '127.0.0.1', () => s.close(resolve));
  });
  const cwd = join(root, t.name);
  const local = join(cwd, '.local');
  const env = { ...process.env,
    TMPDIR: join(local, 'tmp'), XDG_CACHE_HOME: join(local, 'cache'), npm_config_cache: join(local, 'cache', 'npm'),
    NEXT_TELEMETRY_DISABLED: '1', PRISMA_HIDE_UPDATE_MESSAGE: '1', CHECKPOINT_DISABLE: '1',
    JOINCEPT_NEXT_DIST: t.dist, JOINCEPT_PREVIEW_PORT: String(t.port), JOINCEPT_PREVIEW_ASSETS: join(cwd, 'live-assets'),
  };
  for (const dir of [env.TMPDIR, env.npm_config_cache]) mkdirSync(dir, {recursive:true, mode:0o700});
  restoreAssets(cwd, env);
  t.options = { cwd, env, stdio:'inherit' };
  function npm(...args) {
    const result = spawnSync('npm', args, t.options);
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status || 1);
  }
  const install = !existsSync(join(cwd, 'node_modules', 'next', 'package.json'));
  if (install) npm('ci', '--no-audit', '--no-fund');
  if (install || !existsSync(join(cwd, t.dist, 'BUILD_ID')) || process.env.REBUILD === '1') npm('run', 'build');
}
const children = new Set();
let stopping = false;
function stop() {
  if (stopping) return;
  stopping = true;
  for (const child of children) if (child.connected) child.disconnect();
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
for (const t of targets) {
  console.log(t.name + ' 预览就绪后请打开 http://127.0.0.1:' + t.port + t.path);
  const child = spawn(process.execPath, ['blue-live/serve.mjs'], {
    ...t.options, detached: true, stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
  });
  children.add(child);
  child.on('exit', code => {
    children.delete(child);
    if (!stopping) {
      process.exitCode = code || 1;
      stop();
    }
  });
}
