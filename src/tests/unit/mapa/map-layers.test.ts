import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type L from 'leaflet';
import { mapConfig, type MapConfig } from '@/config/map';
import {
  DEFAULT_BASE_LAYER_ID,
  MAP_BASE_LAYER_OPTIONS,
  detachBaseTileLayer,
  resolveBaseLayerSpec,
  sanitizeBaseLayerId,
  swapLeafletBaseLayer,
} from '@/components/map/map-layers';
import MapLayerSwitcher from '@/components/map/MapLayerSwitcher';
import switcherStyles from '@/components/map/MapLayerSwitcher.module.css';

function createTestMapConfig(overrides?: Partial<MapConfig['satellite']>): MapConfig {
  return {
    ...mapConfig,
    satellite: {
      ...mapConfig.satellite,
      ...overrides,
    },
  };
}

describe('Camadas Base do Mapa (OSM e Satélite Esri World Imagery)', () => {
  describe('1. Resolução e sanitização da camada base (map-layers.ts)', () => {
    it('mantém OpenStreetMap (osm) como camada padrão inicial', () => {
      expect(DEFAULT_BASE_LAYER_ID).toBe('osm');
      expect(MAP_BASE_LAYER_OPTIONS.map((opt) => opt.id)).toEqual(['osm', 'satellite']);
      expect(MAP_BASE_LAYER_OPTIONS.map((opt) => opt.label)).toEqual(['Mapa', 'Satélite']);
    });

    it('sanitiza valores inesperados (incluindo false vindo de mocks) e respeita satelliteEnabled', () => {
      expect(sanitizeBaseLayerId('satellite', true)).toBe('satellite');
      expect(sanitizeBaseLayerId('satellite', false)).toBe('osm');
      expect(sanitizeBaseLayerId('osm', true)).toBe('osm');
      expect(sanitizeBaseLayerId(false, true)).toBe('osm');
      expect(sanitizeBaseLayerId(undefined, true)).toBe('osm');
      expect(sanitizeBaseLayerId('hybrid', true)).toBe('osm');
    });

    it('resolve especificação OpenStreetMap sem maxNativeZoom', () => {
      const config = createTestMapConfig();
      const spec = resolveBaseLayerSpec('osm', config);

      expect(spec.id).toBe('osm');
      expect(spec.url).toBe(config.tileUrl);
      expect(spec.options).toEqual({
        attribution: config.attribution,
        minZoom: config.minZoom,
        maxZoom: config.maxZoom,
      });
      expect(spec.options.maxNativeZoom).toBeUndefined();
    });

    it('resolve especificação Satélite Esri com maxNativeZoom e maxZoom configurados', () => {
      const config = createTestMapConfig({
        enabled: true,
        maxNativeZoom: 17,
        maxZoom: 19,
      });
      const spec = resolveBaseLayerSpec('satellite', config);

      expect(spec.id).toBe('satellite');
      expect(spec.url).toContain('World_Imagery');
      expect(spec.url.startsWith('https://')).toBe(true);
      expect(spec.options).toEqual({
        attribution: config.satellite.attribution,
        minZoom: config.minZoom,
        maxZoom: 19,
        maxNativeZoom: 17,
      });
    });

    it('reverte para OSM quando satélite está desabilitado na configuração', () => {
      const config = createTestMapConfig({ enabled: false });
      const spec = resolveBaseLayerSpec('satellite', config);

      expect(spec.id).toBe('osm');
      expect(spec.url).toBe(config.tileUrl);
      expect(spec.options.maxNativeZoom).toBeUndefined();
    });
  });

  describe('2. Troca simétrica de TileLayer preservando instância do mapa e marcadores', () => {
    it('desacopla listeners antigos, remove camada anterior, sincroniza maxZoom e mantém camada ao fundo', () => {
      const oldErrorHandler = vi.fn();
      const oldLoadHandler = vi.fn();
      const oldLayer = {
        off: vi.fn(),
        on: vi.fn(),
        addTo: vi.fn(),
      } as unknown as L.TileLayer;

      const newLayer = {
        on: vi.fn(),
        off: vi.fn(),
        addTo: vi.fn(),
        bringToBack: vi.fn(),
      } as unknown as L.TileLayer;

      const mockMap = {
        hasLayer: vi.fn(() => true),
        removeLayer: vi.fn(),
        setMaxZoom: vi.fn(),
        remove: vi.fn(),
      } as unknown as L.Map;

      const mockLeaflet = {
        tileLayer: vi.fn(() => newLayer),
      } as unknown as typeof L;

      const onTileError = vi.fn();
      const onTileLoad = vi.fn();
      const config = createTestMapConfig({ maxNativeZoom: 17, maxZoom: 19 });

      const result = swapLeafletBaseLayer({
        leaflet: mockLeaflet,
        map: mockMap,
        currentLayer: oldLayer,
        currentHandlers: {
          tileerror: oldErrorHandler,
          tileload: oldLoadHandler,
        },
        nextLayerId: 'satellite',
        config,
        onTileError,
        onTileLoad,
      });

      // Limpeza simétrica da camada anterior
      expect(oldLayer.off).toHaveBeenCalledWith('tileerror', oldErrorHandler);
      expect(oldLayer.off).toHaveBeenCalledWith('tileload', oldLoadHandler);
      expect(mockMap.hasLayer).toHaveBeenCalledWith(oldLayer);
      expect(mockMap.removeLayer).toHaveBeenCalledWith(oldLayer);

      // Adição limpa da nova camada satélite
      expect(mockLeaflet.tileLayer).toHaveBeenCalledWith(
        config.satellite.tileUrl,
        expect.objectContaining({
          attribution: config.satellite.attribution,
          minZoom: config.minZoom,
          maxZoom: 19,
          maxNativeZoom: 17,
        })
      );
      expect(newLayer.on).toHaveBeenCalledWith('tileerror', onTileError);
      expect(newLayer.on).toHaveBeenCalledWith('tileload', onTileLoad);
      expect(mockMap.setMaxZoom).toHaveBeenCalledWith(19);
      expect(newLayer.addTo).toHaveBeenCalledWith(mockMap);
      expect(newLayer.bringToBack).toHaveBeenCalledTimes(1);

      // Instância principal do mapa não é destruída
      expect(mockMap.remove).not.toHaveBeenCalled();

      expect(result.layerId).toBe('satellite');
      expect(result.tileLayer).toBe(newLayer);
      expect(result.handlers).toEqual({
        tileerror: onTileError,
        tileload: onTileLoad,
      });
    });

    it('opera com segurança quando mocks mínimos não implementam off, hasLayer, setMaxZoom ou bringToBack', () => {
      const minimalOldLayer = { on: vi.fn(), addTo: vi.fn() } as unknown as L.TileLayer;
      const minimalNewLayer = { on: vi.fn(), addTo: vi.fn() } as unknown as L.TileLayer;
      const minimalMap = { removeLayer: vi.fn() } as unknown as L.Map;
      const minimalLeaflet = {
        tileLayer: vi.fn(() => minimalNewLayer),
      } as unknown as typeof L;

      expect(() =>
        swapLeafletBaseLayer({
          leaflet: minimalLeaflet,
          map: minimalMap,
          currentLayer: minimalOldLayer,
          currentHandlers: { tileerror: vi.fn(), tileload: vi.fn() },
          nextLayerId: 'osm',
          config: createTestMapConfig(),
          onTileError: vi.fn(),
          onTileLoad: vi.fn(),
        })
      ).not.toThrow();

      expect(minimalMap.removeLayer).toHaveBeenCalledWith(minimalOldLayer);
      expect(minimalNewLayer.addTo).toHaveBeenCalledWith(minimalMap);

      expect(() => detachBaseTileLayer(null, minimalOldLayer, null)).not.toThrow();
      expect(() => detachBaseTileLayer(minimalMap, null, null)).not.toThrow();
    });
  });

  describe('3. Componente <MapLayerSwitcher /> (Semântica, A11y e Isolamento de Eventos)', () => {
    it('renderiza grupo acessível com botões nativos Mapa/Satélite e aria-pressed correto', () => {
      const htmlOsm = renderToString(
        React.createElement(MapLayerSwitcher, {
          activeLayer: 'osm',
          onChange: vi.fn(),
        })
      );

      expect(htmlOsm).toContain('role="group"');
      expect(htmlOsm).toContain('aria-label="Camada base do mapa"');
      expect(htmlOsm).toContain(`class="${switcherStyles.switcher}"`);
      expect(htmlOsm).toContain('data-testid="map-layer-switcher"');
      expect(htmlOsm).toContain('data-testid="map-layer-option-osm"');
      expect(htmlOsm).toContain('data-testid="map-layer-option-satellite"');
      expect(htmlOsm).toContain('type="button"');
      expect(htmlOsm).toContain('aria-pressed="true"');
      expect(htmlOsm).toContain('aria-pressed="false"');
      expect(htmlOsm).toContain('Mapa');
      expect(htmlOsm).toContain('Satélite');
      expect(htmlOsm).toContain('aria-hidden="true"');

      const htmlSatellite = renderToString(
        React.createElement(MapLayerSwitcher, {
          activeLayer: 'satellite',
          onChange: vi.fn(),
        })
      );

      expect(htmlSatellite).toContain(
        `${switcherStyles.optionButton} ${switcherStyles.optionButtonActive}`
      );
    });

    it('isola propagação de eventos para o Leaflet sem impedir ação nativa e aciona onChange somente ao trocar camada', () => {
      const onChange = vi.fn();
      const element = MapLayerSwitcher({
        activeLayer: 'osm',
        onChange,
      });

      const eventHandlers = [
        'onClick',
        'onDoubleClick',
        'onMouseDown',
        'onPointerDown',
        'onTouchStart',
        'onWheel',
        'onKeyDown',
      ] as const;

      for (const handlerName of eventHandlers) {
        const handler = element.props[handlerName] as
          | ((event: { stopPropagation: () => void; preventDefault: () => void }) => void)
          | undefined;
        expect(typeof handler).toBe('function');

        const stopPropagation = vi.fn();
        const preventDefault = vi.fn();
        handler?.({ stopPropagation, preventDefault });

        expect(stopPropagation).toHaveBeenCalledTimes(1);
        expect(preventDefault).not.toHaveBeenCalled();
      }

      const buttons = React.Children.toArray(element.props.children) as React.ReactElement<{
        onClick: () => void;
        'aria-pressed': boolean;
        'data-testid': string;
      }>[];

      expect(buttons).toHaveLength(2);
      const osmButton = buttons[0]!;
      const satelliteButton = buttons[1]!;

      expect(osmButton.props['aria-pressed']).toBe(true);
      expect(satelliteButton.props['aria-pressed']).toBe(false);

      // Clicar na camada já ativa é idempotente
      osmButton.props.onClick();
      expect(onChange).not.toHaveBeenCalled();

      // Clicar na camada inativa dispara a troca
      satelliteButton.props.onClick();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith('satellite');
    });
  });

  describe('4. Guardrails CSS de Contraste WCAG AA, Toque e Breakpoints Responsivos', () => {
    const mapComponentsDir = path.resolve(process.cwd(), 'src/components/map');

    it('garante alvos >= 44x44px, foco visível, prefers-reduced-motion e ausência de spinners em MapLayerSwitcher.module.css', () => {
      const css = fs.readFileSync(
        path.join(mapComponentsDir, 'MapLayerSwitcher.module.css'),
        'utf-8'
      );

      expect(css).toContain('min-height: 30px;');
      expect(css).toContain('min-height: 44px;');
      expect(css).toContain('min-width: 44px;');
      expect(css).toContain('z-index: 999;');
      expect(css).toContain('top: 100px;');
      expect(css).toContain('left: 12px;');
      expect(css).toContain(':focus-visible');
      expect(css).toContain('outline: 2px solid #0b4f6c;');
      expect(css).toContain('@media (max-width: 900px)');
      expect(css).toContain('@media (max-width: 640px)');
      expect(css).toContain('@media (max-width: 380px)');
      expect(css).toContain('@media (prefers-reduced-motion: reduce)');
      expect(css).not.toContain('@keyframes');
      expect(css).not.toContain('rotate(');
    });

    it('garante contraste reforçado da atribuição/escala e folga responsiva contra atribuição Esri em LeafletMap.module.css', () => {
      const css = fs.readFileSync(
        path.join(mapComponentsDir, 'LeafletMap.module.css'),
        'utf-8'
      );

      expect(css).toContain('background-color: rgba(255, 255, 255, 0.95);');
      expect(css).toContain('color: #0369a1;');
      expect(css).toContain('.leaflet-top.leaflet-left');
      expect(css).toContain('top: 8px;');
      expect(css).toContain('.leaflet-control-zoom a:focus-visible');
      expect(css).toContain('border: 2px solid #334155;');
      expect(css).toContain('border-top: none;');
      expect(css).toContain('bottom: 32px;');
      expect(css).toContain('bottom: 38px;');
      expect(css).toContain('bottom: 48px;');
      expect(css).toContain('margin-bottom: 38px;');
      expect(css).toContain('margin-bottom: 48px;');
    });

    it('garante anel de contraste e algarismos tabulares nos clusters em map-markers.module.css', () => {
      const css = fs.readFileSync(
        path.join(mapComponentsDir, 'map-markers.module.css'),
        'utf-8'
      );

      expect(css).toContain('drop-shadow(0 2px 6px rgba(15, 23, 42, 0.5))');
      expect(css).toContain('border: 2px solid rgba(255, 255, 255, 0.92);');
      expect(css).toContain('font-variant-numeric: tabular-nums;');
    });

    it('mantém feedback cards em tablet e mobile abaixo do MapLayerSwitcher sem colisão', () => {
      const feedbackCss = fs.readFileSync(
        path.join(mapComponentsDir, 'MapFeedback.module.css'),
        'utf-8'
      );
      const mapCss = fs.readFileSync(
        path.join(mapComponentsDir, 'LeafletMap.module.css'),
        'utf-8'
      );

      expect(feedbackCss).toContain('@media (max-width: 900px)');
      expect(feedbackCss).toContain('top: 190px;');
      expect(feedbackCss).toContain('top: 158px;');
      expect(mapCss).toContain('top: 190px;');
      expect(mapCss).toContain('top: 158px;');
    });
  });
});
