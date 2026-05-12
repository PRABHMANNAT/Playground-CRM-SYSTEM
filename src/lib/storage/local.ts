import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import type { StorageDriver, StoredFile, UploadInput } from "./types.js";

export class LocalStorageDriver implements StorageDriver {
  constructor(private readonly root: string) {}

  async putObject(input: UploadInput): Promise<StoredFile> {
    const filePath = resolve(this.root, input.key);
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, input.body);
    return { key: input.key, size: input.body.length };
  }

  async getObject(key: string) {
    return readFile(resolve(this.root, key));
  }

  async getSignedUrl(key: string) {
    return join(this.root, key);
  }
}
