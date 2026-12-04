/** Private, persistent TXT storage using the officially bundled Vercel Blob SDK. */
import { BlobNotFoundError, del, get, head, put } from '@vercel/blob';
import { computeFileSha256, toBinaryBuffer } from '../crypto';
import { StorageDriverNotConfiguredError, StorageError, StorageFileNotFoundError } from '../storage.errors';
import type { StorageDriver, StorageFileInfo, StoragePayload, StorageUploadOptions, StorageUploadResult } from '../storage.types';

export class VercelBlobStorageDriver implements StorageDriver {
  private readonly token: string;

  constructor(token: string) {
    if (!token?.trim()) {
      throw new StorageDriverNotConfiguredError('VercelBlobStorageDriver', 'BLOB_READ_WRITE_TOKEN não informado.');
    }
    this.token = token.trim();
  }

  async upload(payload: StoragePayload, options: StorageUploadOptions): Promise<StorageUploadResult> {
    if (options.isPrivate === false) {
      throw new StorageError('O armazenamento de importações aceita apenas arquivos privados.', 400);
    }
    const buffer = toBinaryBuffer(payload);
    const contentType = options.contentType ?? 'application/octet-stream';
    try {
      const blob = await put(options.pathname, buffer, {
        access: 'private', token: this.token, addRandomSuffix: false, contentType,
      });
      return {
        pathname: blob.pathname, url: blob.url, sizeBytes: buffer.byteLength,
        contentType: blob.contentType, hashSha256: computeFileSha256(buffer), uploadedAt: new Date(),
      };
    } catch (error) {
      throw this.storageError(error, 'Falha no upload privado para o Vercel Blob.');
    }
  }

  async download(pathname: string): Promise<Buffer> {
    try {
      const result = await get(pathname, { access: 'private', token: this.token, useCache: false });
      if (!result) throw new StorageFileNotFoundError(pathname);
      if (result.statusCode !== 200) throw new StorageError('Resposta inesperada do armazenamento privado.', 502);
      return Buffer.from(await new Response(result.stream).arrayBuffer());
    } catch (error) {
      if (error instanceof BlobNotFoundError) throw new StorageFileNotFoundError(pathname);
      throw this.storageError(error, 'Falha ao recuperar arquivo privado do Vercel Blob.');
    }
  }

  async delete(pathname: string): Promise<void> {
    try {
      await del(pathname, { token: this.token });
    } catch (error) {
      throw this.storageError(error, 'Falha ao remover arquivo do Vercel Blob.');
    }
  }

  async head(pathname: string): Promise<StorageFileInfo | null> {
    try {
      const result = await head(pathname, { token: this.token });
      return { pathname: result.pathname, sizeBytes: result.size, contentType: result.contentType, uploadedAt: result.uploadedAt };
    } catch (error) {
      if (error instanceof BlobNotFoundError) return null;
      throw this.storageError(error, 'Falha ao consultar arquivo do Vercel Blob.');
    }
  }

  async exists(pathname: string): Promise<boolean> {
    return (await this.head(pathname)) !== null;
  }

  private storageError(error: unknown, message: string): StorageError {
    return error instanceof StorageError ? error : new StorageError(message, 502);
  }
}
