import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync, openSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
import { parse } from "dotenv";

const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const local = join(root, ".playground");
mkdirSync(local, { recursive: true, mode: 0o700 });
const envPath = join(root, ".env");
const saved = existsSync(envPath) ? parse(readFileSync(envPath)) : {};
const env = { ...saved, ...process.env };
const secret = () => randomBytes(32).toString("hex");

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, env, encoding: "utf8", ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command.split("/").pop()} failed: ${result.stderr || result.stdout || result.status}`);
  return result.stdout?.trim() ?? "";
}
function addEnv(values) {
  const missing = Object.entries(values).filter(([key]) => !env[key]);
  if (!missing.length) return;
  appendFileSync(envPath, `\n${missing.map(([key, value]) => `${key}=${JSON.stringify(value)}`).join("\n")}\n`, { mode: 0o600 });
  for (const [key, value] of missing) env[key] = value;
}

if (!env.DATABASE_URL) {
  const password = secret();
  addEnv({ DATABASE_URL: `postgresql://playground:${password}@127.0.0.1:55432/playground_hq?schema=public`, PLAYGROUND_LOCAL_SERVICES: "true" });
}
addEnv({
  NODE_ENV: "development", HOST: "127.0.0.1", PORT: "3000", AUTH_MODE: "workspace",
  WORKSPACE_NAME: "Playground CRM", WORKSPACE_SLUG: "playground-hq", ORCHESTRA_PROFILE: "full",
  APP_BASE_URL: "http://127.0.0.1:3000", FRONTEND_BASE_URL: "http://127.0.0.1:5173",
  CORS_ALLOWED_ORIGINS: "http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:3000,http://localhost:3000",
  JWT_ACCESS_SECRET: secret(), JWT_REFRESH_SECRET: secret(), CLIENT_SHARE_TOKEN_SECRET: secret(),
  CONNECTOR_OAUTH_STATE_SECRET: secret(), CONNECTOR_CREDENTIAL_ENCRYPTION_KEY: secret(),
  SIGNUP_MODE: "disabled", QUEUE_MODE: "bullmq", QUEUE_PREFIX: "playground",
  REDIS_URL: `redis://:${secret()}@127.0.0.1:56379`, STORAGE_DRIVER: "local", STORAGE_LOCAL_ROOT: "./storage",
  LOG_LEVEL: "info"
});

if (env.PLAYGROUND_LOCAL_SERVICES === "true") {
  const candidates = [env.PG_BIN, "/opt/homebrew/opt/postgresql@18/bin", "/usr/local/opt/postgresql@18/bin"];
  const configured = spawnSync("pg_config", ["--bindir"], { encoding: "utf8" });
  if (configured.status === 0) candidates.push(configured.stdout.trim());
  const pg = candidates.find((directory) => directory && existsSync(join(directory, "initdb")));
  if (!pg) throw new Error("Install PostgreSQL with pgvector, or set PG_BIN to its bin directory.");
  const shared = run(join(pg, "pg_config"), ["--sharedir"]);
  if (!existsSync(join(shared, "extension", "vector.control"))) throw new Error("This PostgreSQL installation needs the pgvector extension.");
  const db = new URL(env.DATABASE_URL);
  if (db.hostname !== "127.0.0.1" || db.port !== "55432" || db.pathname !== "/playground_hq") throw new Error("The local service configuration does not match the dedicated Playground database.");
  const data = join(local, "postgres");
  if (!existsSync(join(data, "PG_VERSION"))) {
    const pwfile = join(local, "database-password");
    writeFileSync(pwfile, decodeURIComponent(db.password), { mode: 0o600 });
    run(join(pg, "initdb"), ["-D", data, "-U", "playground", "--encoding=UTF8", "--locale=C", "--auth-local=trust", "--auth-host=scram-sha-256", `--pwfile=${pwfile}`]);
    appendFileSync(join(data, "postgresql.conf"), "\nlisten_addresses = '127.0.0.1'\nport = 55432\nunix_socket_directories = '/tmp'\n");
  }
  const status = spawnSync(join(pg, "pg_ctl"), ["-D", data, "status"], { stdio: "ignore" });
  if (status.status !== 0) run(join(pg, "pg_ctl"), ["-D", data, "-l", join(local, "postgres.log"), "start", "-w"]);
  const pgEnv = { ...env, PGPASSWORD: decodeURIComponent(db.password) };
  const connection = ["-h", "127.0.0.1", "-p", "55432", "-U", "playground"];
  const found = run(join(pg, "psql"), ["-X", ...connection, "-d", "postgres", "-Atc", "SELECT 1 FROM pg_database WHERE datname = 'playground_hq'"], { env: pgEnv });
  if (found !== "1") run(join(pg, "createdb"), [...connection, "playground_hq"], { env: pgEnv });
  // Historical Supabase hardening migrations reference these inert client roles.
  run(join(pg, "psql"), ["-X", ...connection, "-d", "playground_hq", "-v", "ON_ERROR_STOP=1", "-c", "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF; IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; END $$;"], { env: pgEnv });

  const redis = new URL(env.REDIS_URL);
  if (redis.hostname !== "127.0.0.1" || redis.port !== "56379") throw new Error("The local queue configuration does not match the dedicated Playground Redis service.");
  const redisDir = join(local, "redis");
  mkdirSync(redisDir, { recursive: true });
  const redisConf = join(local, "redis.conf");
  const quoted = (value) => JSON.stringify(value);
  writeFileSync(redisConf, ["bind 127.0.0.1", "port 56379", "protected-mode yes", "appendonly yes", "daemonize yes", `dir ${quoted(redisDir)}`, `pidfile ${quoted(join(local, "redis.pid"))}`, `logfile ${quoted(join(local, "redis.log"))}`, `requirepass ${quoted(decodeURIComponent(redis.password))}`].join("\n"), { mode: 0o600 });
  const redisEnv = { ...env, REDISCLI_AUTH: decodeURIComponent(redis.password) };
  const pong = spawnSync("redis-cli", ["-h", "127.0.0.1", "-p", "56379", "ping"], { env: redisEnv, encoding: "utf8" });
  if (pong.stdout?.trim() !== "PONG") run("redis-server", [redisConf]);
}

console.log("Preparing the persistent Playground database…");
run(process.execPath, ["node_modules/prisma/build/index.js", "generate"], { stdio: "inherit" });
run(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], { stdio: "inherit" });
if (process.argv.includes("--setup")) {
  console.log("Database and queue are ready. Run npm run playground to start the app.");
} else {
  const children = [];
  let stopping = false;
  const stop = () => { if (stopping) return; stopping = true; for (const child of children) child.kill("SIGTERM"); };
  function start(name, args, cwd = root) {
    const log = openSync(join(local, `${name}.log`), "a", 0o600);
    const child = spawn(process.execPath, args, { cwd, env, stdio: ["ignore", log, log] });
    children.push(child);
    child.on("exit", (code) => { if (!stopping) { console.error(`${name} stopped (${code}). Check .playground/${name}.log.`); process.exitCode = code || 1; stop(); } });
    return child;
  }
  process.on("SIGINT", stop); process.on("SIGTERM", stop);
  start("api", ["--import", "tsx", "src/server.ts"]);
  start("worker", ["--import", "tsx", "src/worker.ts"]);
  start("web", [join(root, "apps/beta-web/node_modules/vite/bin/vite.js"), "--host", "127.0.0.1", "--port", "5173", "--strictPort"], join(root, "apps/beta-web"));
  console.log("Playground CRM: http://127.0.0.1:5173\nAPI: http://127.0.0.1:3000\nLogs: .playground/\nDatabase and uploads persist across restarts.");
}
