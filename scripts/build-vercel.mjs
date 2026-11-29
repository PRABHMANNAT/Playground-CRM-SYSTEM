import { readFileSync, writeFileSync, existsSync, mkdirSync, cpSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parsePreviewAccountSeed } from './preview-account-seed.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicSeed = resolve(root, 'apps/beta-web/public/local-accounts.json');
try {
  // Hosted builds must use explicitly configured credentials, never an uploaded
  // developer seed or newly generated passwords that nobody can retrieve.
  const configured = process.env.PLAYGROUND_PREVIEW_ACCOUNTS_JSON;
  const raw = configured || (!process.env.VERCEL && existsSync(publicSeed) ? readFileSync(publicSeed, 'utf8') : null);
  if (!raw) throw new Error('Set PLAYGROUND_PREVIEW_ACCOUNTS_JSON in Vercel to the contents of your generated local-accounts.json. See docs/VERCEL_UI_DEPLOYMENT.md.');
  const seed = parsePreviewAccountSeed(raw);
  // Use a separate public directory so local profiles and developer files are
  // never overwritten or copied into the deployable site.
  const publicDir = resolve(root, '.playground/vercel-public');
  mkdirSync(publicDir, { recursive: true });
  cpSync(resolve(root, 'apps/beta-web/public/founders'), resolve(publicDir, 'founders'), { recursive: true });
  cpSync(resolve(root, 'apps/beta-web/public/favicon.svg'), resolve(publicDir, 'favicon.svg'));
  writeFileSync(resolve(publicDir, 'local-accounts.json'), JSON.stringify(seed));
  const result = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['--prefix', 'apps/beta-web', 'run', 'build'], {
    cwd: root, stdio: 'inherit', shell: process.platform === 'win32',
    env: { ...process.env, VITE_PREVIEW_MODE: 'true', PLAYGROUND_VERCEL_PUBLIC_DIR: publicDir },
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Could not prepare the Vercel preview build.');
  process.exitCode = 1;
}
