import { get, issueSignedToken, presignUrl, put } from "@vercel/blob";
import type { StorageDriver, StoredFile, UploadInput } from "./types.js";

/** Shared private object storage for the API and background worker. */
export class VercelBlobStorageDriver implements StorageDriver {
  constructor(private readonly signedUrlTtlSeconds: number) {}

  async putObject(input: UploadInput): Promise<StoredFile> {
    await put(input.key, input.body, {
      access: "private", contentType: input.contentType,
      addRandomSuffix: false, allowOverwrite: true
    });
    return { key: input.key, size: input.body.length };
  }

  async getObject(key: string): Promise<Buffer> {
    const result = await get(key, { access: "private", useCache: false });
    if (!result || result.statusCode !== 200) throw new Error("Stored file was not found.");
    return Buffer.from(await new Response(result.stream).arrayBuffer());
  }

  async getSignedUrl(key: string): Promise<string> {
    const validUntil = Date.now() + this.signedUrlTtlSeconds * 1_000;
    const token = await issueSignedToken({ pathname: key, operations: ["get"], validUntil });
    const result = await presignUrl(token, {
      pathname: key, operation: "get", access: "private", validUntil
    });
    return result.presignedUrl;
  }
}
