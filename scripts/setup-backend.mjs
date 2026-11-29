import { readFileSync, writeFileSync, existsSync, mkdirSync, appendFileSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const local = join(root, '.playground'); mkdirSync(local, { recursive: true });
const officialBin = join(local, 'postgres-official/pgsql/bin');
const bin = process.env.PG_BIN || (existsSync(join(officialBin, 'postgres.exe')) ? officialBin : join(local, 'postgres-runtime/embedded_postgres/pginstall/bin'));
const executable = (name) => join(bin, name + (process.platform === 'win32' ? '.exe' : ''));
function run(command, args, env = process.env, stdio = "pipe") {
  const result = spawnSync(command, args, { cwd: root, env, encoding: 'utf8', windowsHide: true, stdio });
  if (result.status !== 0) throw new Error(`${command.split(/[\\/]/).pop()} failed: ${result.stderr || result.stdout || result.error?.message}`);
  return result.stdout?.trim() ?? "";
}
if (!existsSync(executable('initdb'))) throw new Error('Set PG_BIN to an official PostgreSQL bin directory with pgcrypto and a matching pgvector extension. See docs/CRM_BACKEND.md.');
const envFile = join(local, 'backend.env');
if (!existsSync(envFile)) {
  const secret = () => randomBytes(32).toString('hex');
  const settings = { NODE_ENV: 'production', DEPLOYMENT_ENV: 'development', AUTH_MODE: 'required', SIGNUP_MODE: 'disabled',
    PORT: '5177', HOST: '127.0.0.1', APP_BASE_URL: 'http://127.0.0.1:5177', FRONTEND_BASE_URL: 'http://localhost:5178',
    CORS_ALLOWED_ORIGINS: 'http://localhost:5178,http://127.0.0.1:5178',
    DATABASE_URL: `postgresql://playground:${secret()}@127.0.0.1:55432/playground_hq`,
    JWT_ACCESS_SECRET: secret(), JWT_REFRESH_SECRET: secret(), CLIENT_SHARE_TOKEN_SECRET: secret(),
    CONNECTOR_OAUTH_STATE_SECRET: secret(), CONNECTOR_CREDENTIAL_ENCRYPTION_KEY: secret(),
    QUEUE_MODE: 'inline', STORAGE_DRIVER: 'local', STORAGE_LOCAL_ROOT: './storage', OBSERVABILITY_MODE: 'platform',
    WORKSPACE_SLUG: 'playground-hq', WORKSPACE_NAME: 'Playground HQ', LOG_LEVEL: 'info',
  };
  writeFileSync(envFile, Object.entries(settings).map(([key, value]) => `${key}=${value}`).join('\n') + '\n', { mode: 0o600, flag: 'wx' });
}
const env = { ...process.env };
for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) { const index = line.indexOf('='); if (index > 0) env[line.slice(0, index)] = line.slice(index + 1); }
const connection = new URL(env.DATABASE_URL);
if (connection.hostname !== '127.0.0.1' || connection.port !== '55432' || connection.pathname !== '/playground_hq') throw new Error('Local setup only operates on its dedicated database at 127.0.0.1:55432/playground_hq.');
const data = join(local, 'postgres-data');
if (!existsSync(join(data, 'PG_VERSION'))) {
  const passwordFile = join(local, 'postgres-password'); writeFileSync(passwordFile, decodeURIComponent(connection.password), { mode: 0o600 });
  run(executable('initdb'), ['-D', data, '-U', 'playground', '--encoding=UTF8', '--locale=C', '--auth-host=scram-sha-256', '--auth-local=scram-sha-256', `--pwfile=${passwordFile}`]);
  appendFileSync(join(data, 'postgresql.conf'), "\nlisten_addresses = '127.0.0.1'\nport = 55432\n");
}
const status = spawnSync(executable('pg_ctl'), ['-D', data, 'status'], { windowsHide: true });
if (status.status !== 0) run(executable('pg_ctl'), ['-D', data, '-l', join(local, 'postgres.log'), '-w', 'start'], process.env, 'ignore');
const pgEnv = { ...env, PGPASSWORD: decodeURIComponent(connection.password) };
const psql = (db, sql) => run(executable('psql'), ['-X', '-h', '127.0.0.1', '-p', '55432', '-U', 'playground', '-d', db, '-v', 'ON_ERROR_STOP=1', '-Atc', sql], pgEnv);
if (psql('postgres', "SELECT 1 FROM pg_database WHERE datname = 'playground_hq'") !== '1') psql('postgres', 'CREATE DATABASE playground_hq');
psql('playground_hq', "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF; IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; END $$; CREATE EXTENSION IF NOT EXISTS vector; CREATE EXTENSION IF NOT EXISTS pg_trgm;");
console.log('Local PostgreSQL and pgvector are ready. Applying database migrations…');
console.log(run(process.execPath, ['node_modules/prisma/build/index.js', 'generate'], env));
console.log(run(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], env));
console.log(run(process.execPath, ['--import', 'tsx', 'scripts/seed-founders.ts'], env));
console.log('Backend database ready. Start API: node --env-file=.playground/backend.env --import tsx src/server.ts');
