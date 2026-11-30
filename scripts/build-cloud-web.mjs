import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const publicDir = resolve('.playground/cloud-public');
mkdirSync(publicDir, { recursive: true });
cpSync('apps/beta-web/public/founders', resolve(publicDir, 'founders'), { recursive: true });
cpSync('apps/beta-web/public/favicon.svg', resolve(publicDir, 'favicon.svg'));
cpSync('apps/beta-web/public/playground-mark-white.png', resolve(publicDir, 'playground-mark-white.png'));
cpSync('apps/beta-web/public/memory-assets', resolve(publicDir, 'memory-assets'), { recursive: true });
cpSync('apps/beta-web/public/desktop-alerts-sw.js', resolve(publicDir, 'desktop-alerts-sw.js'));
// A live backend must never publish browser-side password verifiers.
rmSync(resolve(publicDir, 'local-accounts.json'), { force: true });
const result = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', ...process.argv.slice(2)], {
  stdio: 'inherit', cwd: resolve('apps/beta-web'),
  env: { ...process.env, VITE_PREVIEW_MODE: 'false', VITE_AUTH_MODE: 'required', VITE_API_URL: '', PLAYGROUND_VERCEL_PUBLIC_DIR: publicDir },
});
process.exitCode = result.status ?? 1;
