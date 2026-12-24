import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const archives = fileURLToPath(new URL('.', import.meta.url));
const manifest = JSON.parse(readFileSync(join(archives, 'manifest.json'), 'utf8'));
const sha256 = path => createHash('sha256').update(readFileSync(path)).digest('hex');

export function restoreAssets(cwd, env) {
  const dest = join(cwd, 'live-assets');
  mkdirSync(dest, {recursive: true});
  for (const [name, record] of Object.entries(manifest)) {
    const absent = Object.keys(record.files).filter(file => !existsSync(join(dest, file)));
    if (!absent.length) continue;
    const archive = join(archives, name);
    if (sha256(archive) !== record.sha256) throw new Error(name + ' 内容损坏，请从仓库重新下载。');
    console.log('准备预览素材 ' + name);
    // Only extract missing files. Keep any local edits made after the first run.
    const result = spawnSync('unzip', ['-qn', archive, ...absent, '-d', dest], {cwd, env, stdio:'inherit'});
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error('无法解压 ' + name);
    for (const file of absent) {
      if (sha256(join(dest, file)) !== record.files[file]) throw new Error('素材校验失败 ' + file);
    }
  }
}
