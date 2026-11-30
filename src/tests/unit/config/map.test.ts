import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('Configuração do Mapa do Cliente (src/config/map.ts)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('deve carregar com valores customizados válidos das variáveis de ambiente', async () => {
    process.env.NEXT_PUBLIC_TILE_URL = 'https://custom-tiles.org/{z}/{x}/{y}.png';
    process.env.NEXT_PUBLIC_TILE_ATTRIBUTION = '&copy; Custom Provider';
    process.env.NEXT_PUBLIC_TILE_MIN_ZOOM = '8';
    process.env.NEXT_PUBLIC_TILE_MAX_ZOOM = '18';
    process.env.NEXT_PUBLIC_MAP_DEFAULT_LAT = '-7.2000';
    process.env.NEXT_PUBLIC_MAP_DEFAULT_LNG = '-39.3000';
    process.env.NEXT_PUBLIC_MAP_DEFAULT_ZOOM = '12';

    const { mapConfig } = await import('@/config/map');

    expect(mapConfig.tileUrl).toBe('https://custom-tiles.org/{z}/{x}/{y}.png');
    expect(mapConfig.attribution).toBe('&copy; Custom Provider');
    expect(mapConfig.minZoom).toBe(8);
    expect(mapConfig.maxZoom).toBe(18);
    expect(mapConfig.defaultLat).toBe(-7.2);
    expect(mapConfig.defaultLng).toBe(-39.3);
    expect(mapConfig.defaultZoom).toBe(12);
    expect(mapConfig.caririBounds).toEqual([
      [-8.0, -40.5],
      [-6.5, -38.5],
    ]);
  });

  it('deve aplicar fallbacks padrão da região do Cariri quando variáveis estiverem ausentes', async () => {
    delete process.env.NEXT_PUBLIC_TILE_URL;
    delete process.env.NEXT_PUBLIC_TILE_ATTRIBUTION;
    delete process.env.NEXT_PUBLIC_TILE_MIN_ZOOM;
    delete process.env.NEXT_PUBLIC_TILE_MAX_ZOOM;
    delete process.env.NEXT_PUBLIC_MAP_DEFAULT_LAT;
    delete process.env.NEXT_PUBLIC_MAP_DEFAULT_LNG;
    delete process.env.NEXT_PUBLIC_MAP_DEFAULT_ZOOM;

    const { mapConfig } = await import('@/config/map');

    expect(mapConfig.tileUrl).toBe('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png');
    expect(mapConfig.attribution).toContain('OpenStreetMap');
    expect(mapConfig.minZoom).toBe(6);
    expect(mapConfig.maxZoom).toBe(19);
    expect(mapConfig.defaultLat).toBeCloseTo(-7.23456789);
    expect(mapConfig.defaultLng).toBeCloseTo(-39.12345678);
    expect(mapConfig.defaultZoom).toBe(10);
    expect(mapConfig.caririBounds).toEqual([
      [-8.0, -40.5],
      [-6.5, -38.5],
    ]);
  });

  it('deve aplicar fallback seguro se a URL do tile for malformada', async () => {
    process.env.NEXT_PUBLIC_TILE_URL = 'url-invalida-sem-protocolo';

    const { mapConfig } = await import('@/config/map');

    expect(mapConfig.tileUrl).toBe('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png');
  });

  it('deve aplicar fallback seguro se latitude ou longitude estiverem fora dos limites válidos', async () => {
    process.env.NEXT_PUBLIC_MAP_DEFAULT_LAT = '-95'; // Latitude inválida (< -90)
    process.env.NEXT_PUBLIC_MAP_DEFAULT_LNG = '200'; // Longitude inválida (> 180)

    const { mapConfig } = await import('@/config/map');

    expect(mapConfig.defaultLat).toBe(-7.23456789);
    expect(mapConfig.defaultLng).toBe(-39.12345678);
  });

  it('deve aplicar fallback seguro se minZoom for maior que maxZoom', async () => {
    process.env.NEXT_PUBLIC_TILE_MIN_ZOOM = '15';
    process.env.NEXT_PUBLIC_TILE_MAX_ZOOM = '10';

    const { mapConfig } = await import('@/config/map');

    expect(mapConfig.minZoom).toBe(6);
    expect(mapConfig.maxZoom).toBe(19);
  });

  it('deve carregar configuração padrão Esri World Imagery para satélite quando variáveis estiverem ausentes ou vazias', async () => {
    delete process.env.NEXT_PUBLIC_MAP_SATELLITE_ENABLED;
    process.env.NEXT_PUBLIC_MAP_SATELLITE_TILE_URL = '   ';
    process.env.NEXT_PUBLIC_MAP_SATELLITE_ATTRIBUTION = '';
    delete process.env.NEXT_PUBLIC_MAP_SATELLITE_MAX_NATIVE_ZOOM;
    delete process.env.NEXT_PUBLIC_MAP_SATELLITE_MAX_ZOOM;

    const { mapConfig, DEFAULT_SATELLITE_CONFIG } = await import('@/config/map');

    expect(mapConfig.satellite).toEqual(DEFAULT_SATELLITE_CONFIG);
    expect(mapConfig.satellite.enabled).toBe(true);
    expect(mapConfig.satellite.tileUrl).toMatch(/^https:\/\//);
    expect(mapConfig.satellite.attribution).toContain('Esri');
    expect(mapConfig.satellite.maxNativeZoom).toBe(17);
    expect(mapConfig.satellite.maxZoom).toBe(19);
  });

  it('deve aceitar variáveis customizadas de satélite incluindo NEXT_PUBLIC_MAP_SATELLITE_ENABLED=false', async () => {
    process.env.NEXT_PUBLIC_MAP_SATELLITE_ENABLED = 'false';
    process.env.NEXT_PUBLIC_MAP_SATELLITE_TILE_URL = 'https://sat.exemplo.org/{z}/{y}/{x}.jpg';
    process.env.NEXT_PUBLIC_MAP_SATELLITE_ATTRIBUTION = '&copy; Satélite UFCA';
    process.env.NEXT_PUBLIC_MAP_SATELLITE_MAX_NATIVE_ZOOM = '16';
    process.env.NEXT_PUBLIC_MAP_SATELLITE_MAX_ZOOM = '18';

    const { mapConfig } = await import('@/config/map');

    expect(mapConfig.satellite).toEqual({
      enabled: false,
      tileUrl: 'https://sat.exemplo.org/{z}/{y}/{x}.jpg',
      attribution: '&copy; Satélite UFCA',
      maxNativeZoom: 16,
      maxZoom: 18,
    });
  });

  it('deve isolar fallback de satélite (HTTP inseguro ou maxNativeZoom > maxZoom) sem derrubar config OSM válida', async () => {
    process.env.NEXT_PUBLIC_TILE_URL = 'https://custom-osm.org/{z}/{x}/{y}.png';
    process.env.NEXT_PUBLIC_MAP_SATELLITE_TILE_URL = 'http://inseguro.exemplo.org/{z}/{y}/{x}.jpg';

    const first = await import('@/config/map');
    expect(first.mapConfig.tileUrl).toBe('https://custom-osm.org/{z}/{x}/{y}.png');
    expect(first.mapConfig.satellite).toEqual(first.DEFAULT_SATELLITE_CONFIG);

    vi.resetModules();
    process.env.NEXT_PUBLIC_MAP_SATELLITE_TILE_URL = 'https://sat.exemplo.org/{z}/{y}/{x}.jpg';
    process.env.NEXT_PUBLIC_MAP_SATELLITE_MAX_NATIVE_ZOOM = '20';
    process.env.NEXT_PUBLIC_MAP_SATELLITE_MAX_ZOOM = '18';

    const second = await import('@/config/map');
    expect(second.mapConfig.tileUrl).toBe('https://custom-osm.org/{z}/{x}/{y}.png');
    expect(second.mapConfig.satellite).toEqual(second.DEFAULT_SATELLITE_CONFIG);
  });
});
