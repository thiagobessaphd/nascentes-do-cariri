import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('Validação de Variáveis de Ambiente (env.ts)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    // Restaura o ambiente original
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  const validEnvSetup = () => {
    process.env.DATABASE_URL = 'mysql://user:pass@localhost:3306/db';
    process.env.APP_URL = 'http://localhost:8080';
    process.env.AUTH_URL = 'http://localhost:8080';
    process.env.AUTH_SECRET = '12345678901234567890123456789012';
    process.env.NEXT_PUBLIC_TILE_URL = 'https://tile.openstreetmap.org';
    process.env.NEXT_PUBLIC_TILE_ATTRIBUTION = '&copy; OpenStreetMap';
  };

  it('deve carregar com sucesso quando todas as variáveis obrigatórias são válidas', async () => {
    validEnvSetup();

    const { env } = await import('../../../config/env');

    expect(env.DATABASE_URL).toBe('mysql://user:pass@localhost:3306/db');
    expect(env.APP_URL).toBe('http://localhost:8080');
    expect(env.AUTH_SECRET).toHaveLength(32);

    expect(env.NEXT_PUBLIC_MAP_DEFAULT_ZOOM).toBe(10);
    expect(env.MAX_UPLOAD_SIZE_BYTES).toBe(5242880);
  });

  it('deve lançar exceção fatal se uma variável obrigatória estiver ausente', async () => {
    validEnvSetup();
    delete process.env.DATABASE_URL;

    await expect(import('../../../config/env')).rejects.toThrow(/Variáveis de ambiente inválidas/);
  });

  it('deve lançar exceção fatal se AUTH_SECRET for menor que 32 caracteres', async () => {
    validEnvSetup();
    process.env.AUTH_SECRET = 'secret_inseguro_curto';

    await expect(import('../../../config/env')).rejects.toThrow(/Variáveis de ambiente inválidas/);
  });

  it('deve lançar exceção se URLs fornecidas forem mal formadas', async () => {
    validEnvSetup();
    process.env.APP_URL = 'dominio_sem_http';

    await expect(import('../../../config/env')).rejects.toThrow(/Variáveis de ambiente inválidas/);
  });

  it('deve respeitar a coerção e fallback de variáveis numéricas do Mapa', async () => {
    validEnvSetup();
    process.env.NEXT_PUBLIC_MAP_DEFAULT_LAT = '-8.123';
    process.env.MAX_UPLOAD_SIZE_BYTES = '10000';

    const { env } = await import('../../../config/env');

    expect(env.NEXT_PUBLIC_MAP_DEFAULT_LAT).toBe(-8.123);
    expect(env.MAX_UPLOAD_SIZE_BYTES).toBe(10000);
  });

  it('deve aplicar defaults seguros para variáveis opcionais de satélite e respeitar NEXT_PUBLIC_MAP_SATELLITE_ENABLED=false', async () => {
    validEnvSetup();
    delete process.env.NEXT_PUBLIC_MAP_SATELLITE_ENABLED;
    delete process.env.NEXT_PUBLIC_MAP_SATELLITE_TILE_URL;
    delete process.env.NEXT_PUBLIC_MAP_SATELLITE_ATTRIBUTION;
    delete process.env.NEXT_PUBLIC_MAP_SATELLITE_MAX_NATIVE_ZOOM;
    delete process.env.NEXT_PUBLIC_MAP_SATELLITE_MAX_ZOOM;

    const { env } = await import('../../../config/env');
    expect(env.NEXT_PUBLIC_MAP_SATELLITE_ENABLED).toBe(true);
    expect(env.NEXT_PUBLIC_MAP_SATELLITE_TILE_URL).toMatch(/^https:\/\//);
    expect(env.NEXT_PUBLIC_MAP_SATELLITE_MAX_NATIVE_ZOOM).toBe(17);
    expect(env.NEXT_PUBLIC_MAP_SATELLITE_MAX_ZOOM).toBe(19);

    vi.resetModules();
    validEnvSetup();
    process.env.NEXT_PUBLIC_MAP_SATELLITE_ENABLED = 'false';

    const disabledMod = await import('../../../config/env');
    expect(disabledMod.env.NEXT_PUBLIC_MAP_SATELLITE_ENABLED).toBe(false);
  });

  it('deve rejeitar URL de satélite sem HTTPS ou maxNativeZoom maior que maxZoom', async () => {
    validEnvSetup();
    process.env.NEXT_PUBLIC_MAP_SATELLITE_TILE_URL = 'http://tiles.exemplo.org/{z}/{y}/{x}.jpg';

    await expect(import('../../../config/env')).rejects.toThrow(/Variáveis de ambiente inválidas/);

    vi.resetModules();
    validEnvSetup();
    delete process.env.NEXT_PUBLIC_MAP_SATELLITE_TILE_URL;
    process.env.NEXT_PUBLIC_MAP_SATELLITE_MAX_NATIVE_ZOOM = '20';
    process.env.NEXT_PUBLIC_MAP_SATELLITE_MAX_ZOOM = '18';

    await expect(import('../../../config/env')).rejects.toThrow(/Variáveis de ambiente inválidas/);
  });
});
