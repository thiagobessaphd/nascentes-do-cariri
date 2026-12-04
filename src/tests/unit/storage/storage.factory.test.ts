import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createStorageDriver } from '../../../lib/storage/storage.factory';
import { MemoryStorageDriver } from '../../../lib/storage/drivers/memory-storage.driver';
import { VercelBlobStorageDriver } from '../../../lib/storage/drivers/vercel-blob.driver';

const config = vi.hoisted(() => ({ NODE_ENV: 'production', BLOB_READ_WRITE_TOKEN: undefined as string | undefined }));
vi.mock('@/config/env', () => ({ env: config }));

describe('Persistência obrigatória na Vercel', () => {
  beforeEach(() => { config.BLOB_READ_WRITE_TOKEN = undefined; });
  afterEach(() => vi.unstubAllEnvs());
  it('falha sem token em vez de armazenar silenciosamente em memória', () => {
    vi.stubEnv('VERCEL', '1');
    expect(() => createStorageDriver()).toThrow('armazenamento privado');
  });
  it('mantém a configuração local de Docker sem token', () => {
    vi.stubEnv('VERCEL', '');
    expect(createStorageDriver()).toBeInstanceOf(MemoryStorageDriver);
  });
  it('seleciona o driver persistente quando o token está configurado', () => {
    vi.stubEnv('VERCEL', '1'); config.BLOB_READ_WRITE_TOKEN = 'test-token';
    expect(createStorageDriver()).toBeInstanceOf(VercelBlobStorageDriver);
  });
});
