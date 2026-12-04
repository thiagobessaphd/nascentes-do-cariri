import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BlobNotFoundError, del, get, head, put } from '@vercel/blob';
import { VercelBlobStorageDriver } from '../../../lib/storage/drivers/vercel-blob.driver';
import { StorageFileNotFoundError } from '../../../lib/storage/storage.errors';

vi.mock('@vercel/blob', () => ({
  put: vi.fn(), get: vi.fn(), head: vi.fn(), del: vi.fn(),
  BlobNotFoundError: class extends Error {},
}));

describe('Vercel Blob privado', () => {
  const driver = new VercelBlobStorageDriver('test-token');
  beforeEach(() => vi.resetAllMocks());

  it('publica os arquivos como privados com hash para auditoria', async () => {
    vi.mocked(put).mockResolvedValue({ url: 'https://example.private.blob.vercel-storage.com/file', pathname: 'file', contentType: 'text/plain', contentDisposition: 'attachment', downloadUrl: 'https://example.invalid/download', etag: 'test' });
    const result = await driver.upload('test', { pathname: 'file', contentType: 'text/plain', isPrivate: true });
    expect(put).toHaveBeenCalledWith('file', Buffer.from('test'), expect.objectContaining({ access: 'private', token: 'test-token' }));
    expect(result.hashSha256).toHaveLength(64);
    expect(result.sizeBytes).toBe(4);
  });
  it('rejeita uma tentativa explícita de armazenamento público', async () => {
    await expect(driver.upload('test', { pathname: 'file', isPrivate: false })).rejects.toThrow('apenas arquivos privados');
    expect(put).not.toHaveBeenCalled();
  });
  it('recupera o conteúdo com a API autenticada de arquivos privados', async () => {
    vi.mocked(get).mockResolvedValue({ statusCode: 200, stream: new ReadableStream({ start(controller) { controller.enqueue(Buffer.from('persisted')); controller.close(); } }), headers: new Headers(), blob: { pathname: 'file', url: 'https://example.invalid/file', downloadUrl: 'https://example.invalid/file', contentType: 'text/plain', contentDisposition: 'attachment', cacheControl: 'private', uploadedAt: new Date(), etag: 'test', size: 9 } });
    expect(await driver.download('file')).toEqual(Buffer.from('persisted'));
    expect(get).toHaveBeenCalledWith('file', { access: 'private', token: 'test-token', useCache: false });
  });
  it('informa arquivo inexistente sem tentar uma URL pública', async () => {
    vi.mocked(get).mockResolvedValue(null);
    await expect(driver.download('missing')).rejects.toBeInstanceOf(StorageFileNotFoundError);
  });
  it('distingue ausência de arquivo de falha de autenticação', async () => {
    vi.mocked(head).mockRejectedValueOnce(new BlobNotFoundError());
    expect(await driver.exists('missing')).toBe(false);
    vi.mocked(head).mockRejectedValueOnce(new Error('invalid token'));
    await expect(driver.head('file')).rejects.toThrow('Falha ao consultar arquivo');
  });
  it('remove pelo pathname autenticado para rollback compensatório', async () => {
    await driver.delete('file');
    expect(del).toHaveBeenCalledWith('file', { token: 'test-token' });
  });
});
