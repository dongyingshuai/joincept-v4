import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const directory = fileURLToPath(new URL("../.local/", import.meta.url));
export const localStorageEnv = {
  TMPDIR: join(directory, "tmp"),
  XDG_CACHE_HOME: join(directory, "cache"),
  npm_config_cache: join(directory, "cache", "npm"),
};

for (const path of Object.values(localStorageEnv)) {
  mkdirSync(path, { recursive: true, mode: 0o700 });
}
Object.assign(process.env, localStorageEnv);
