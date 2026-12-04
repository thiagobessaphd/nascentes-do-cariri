import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

describe('Limite de upload publicado no cliente', () => {
  it('exibe e aplica o limite de 4 MiB configurado para Vercel', async () => {
    vi.stubEnv('NEXT_PUBLIC_MAX_UPLOAD_SIZE_BYTES', '4194304'); vi.resetModules();
    const config = await import('../../../modules/importacoes/importacoes.contracts');
    expect(config.MAX_UPLOAD_SIZE_BYTES_CLIENT).toBe(4194304);
    expect(config.MAX_UPLOAD_SIZE_MB_LABEL).toBe('4');
  });
  it.each(['', '-1', 'invalid'])('mantém o padrão local para configuração inválida: %s', async (value) => {
    vi.stubEnv('NEXT_PUBLIC_MAX_UPLOAD_SIZE_BYTES', value); vi.resetModules();
    const config = await import('../../../modules/importacoes/importacoes.contracts');
    expect(config.MAX_UPLOAD_SIZE_BYTES_CLIENT).toBe(5242880);
    expect(config.MAX_UPLOAD_SIZE_MB_LABEL).toBe('5');
  });
});
