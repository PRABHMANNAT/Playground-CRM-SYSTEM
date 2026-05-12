export interface StoredFile {
  key: string;
  size: number;
}

export interface UploadInput {
  key: string;
  body: Buffer;
  contentType: string;
}

export interface StorageDriver {
  putObject(input: UploadInput): Promise<StoredFile>;
  getObject(key: string): Promise<Buffer>;
  getSignedUrl(key: string): Promise<string>;
}
