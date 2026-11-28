import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";

// Explicit env file keeps hosted migrations separate from the local workspace.
const envFile = process.argv.find((arg) => arg.startsWith("--env-file="))?.slice(11);
const settings = envFile ? dotenv.parse(await readFile(envFile)) : process.env;
const databaseUrl = settings.DATABASE_URL_UNPOOLED || settings.DIRECT_URL || settings.DATABASE_URL;
if (!databaseUrl) throw new Error("A database connection is required.");
const database = new PrismaClient({ datasourceUrl: databaseUrl });
try {
  // Managed Postgres installs extension objects as a privileged role. Installing
  // them in the final schema avoids an unsupported relocation in migration 0038.
  await database.$executeRawUnsafe('CREATE SCHEMA IF NOT EXISTS "extensions"');
  const extensions = await database.$queryRawUnsafe(`SELECT e.extname, n.nspname FROM pg_extension e
    JOIN pg_namespace n ON e.extnamespace = n.oid WHERE e.extname IN ('vector', 'pg_trgm')`);
  if (extensions.some((extension) => extension.nspname !== "extensions")) {
    throw new Error("Existing vector/trigram extensions need a reviewed schema migration before this bootstrap can run. No data has been removed.");
  }
  await database.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS "vector" WITH SCHEMA "extensions"');
  await database.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS "pg_trgm" WITH SCHEMA "extensions"');
  await database.$executeRawUnsafe(`DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  END $$;`);
  const [{ name }] = await database.$queryRawUnsafe('SELECT current_database() AS name');
  await database.$executeRawUnsafe(`ALTER DATABASE "${name.replaceAll('"', '""')}" SET search_path TO public, extensions`);
} finally {
  await database.$disconnect();
}

const result = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
  env: { ...process.env, DATABASE_URL: databaseUrl }, stdio: "inherit"
});
process.exitCode = result.status ?? 1;
