import type { AppEnv } from "../../config/env.js";
import { LocalStorageDriver } from "./local.js";
import { S3StorageDriver } from "./s3.js";
import { VercelBlobStorageDriver } from "./vercel-blob.js";

export function createStorageDriver(env: AppEnv) {
  if (env.STORAGE_DRIVER === "vercel_blob") {
    return new VercelBlobStorageDriver(env.SIGNED_URL_TTL_SECONDS);
  }
  if (env.STORAGE_DRIVER === "s3") {
    return new S3StorageDriver(env);
  }

  return new LocalStorageDriver(env.STORAGE_LOCAL_ROOT);
}
