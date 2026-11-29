import { spawnSync } from 'node:child_process';

for (const args of [
  ['node_modules/prisma/build/index.js', 'generate'],
  ['scripts/cloud-migrate.mjs'],
  ['--import', 'tsx', 'scripts/seed-founders.ts'],
  ['scripts/build-cloud-web.mjs'],
]) {
  const result = spawnSync(process.execPath, args, { stdio: 'inherit', env: process.env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
