import type L from 'leaflet';
import type { MapConfig } from '@/config/map';

/**
 * Identificadores suportados para a camada base do mapa público.
 * OpenStreetMap ('osm') permanece sempre como padrão inicial.
 */
export type MapBaseLayerId = 'osm' | 'satellite';

export const DEFAULT_BASE_LAYER_ID: MapBaseLayerId = 'osm';

export interface MapBaseLayerOption {
  readonly id: MapBaseLayerId;
  readonly label: string;
  readonly title: string;
}

export const MAP_BASE_LAYER_OPTIONS: readonly MapBaseLayerOption[] = [
  {
    id: 'osm',
    label: 'Mapa',
    title: 'Visualizar mapa padrão OpenStreetMap',
  },
  {
    id: 'satellite',
    label: 'Satélite',
    title: 'Visualizar imagem de satélite',
  },
] as const;

export interface MapTileLayerSpec {
  readonly id: MapBaseLayerId;
  readonly url: string;
  readonly options: L.TileLayerOptions;
}

export interface TileLayerHandlers {
  readonly tileerror: () => void;
  readonly tileload: () => void;
}

export interface SwapBaseLayerParams {
  readonly leaflet: typeof L;
  readonly map: L.Map;
  readonly currentLayer: L.TileLayer | null;
  readonly currentHandlers: TileLayerHandlers | null;
  readonly nextLayerId: MapBaseLayerId;
  readonly config: MapConfig;
  readonly onTileError: () => void;
  readonly onTileLoad: () => void;
}

export interface SwapBaseLayerResult {
  readonly layerId: MapBaseLayerId;
  readonly tileLayer: L.TileLayer;
  readonly handlers: TileLayerHandlers;
  readonly spec: MapTileLayerSpec;
}

/**
 * Sanitiza o valor de camada base vindo do estado React (incluindo mocks de testes)
 * e garante fallback para 'osm' quando o modo satélite estiver desabilitado.
 */
export function sanitizeBaseLayerId(
  rawLayer: unknown,
  satelliteEnabled: boolean
): MapBaseLayerId {
  if (rawLayer === 'satellite' && satelliteEnabled) {
    return 'satellite';
  }
  return DEFAULT_BASE_LAYER_ID;
}

/**
 * Resolve URL e opções Leaflet para a camada base solicitada a partir do mapConfig.
 * Quando o modo satélite estiver ativo, configura maxNativeZoom para evitar
 * placeholders de zoom indisponível em áreas rurais do Cariri.
 */
export function resolveBaseLayerSpec(
  layerId: MapBaseLayerId,
  config: MapConfig
): MapTileLayerSpec {
  const safeLayerId = sanitizeBaseLayerId(layerId, config.satellite.enabled);

  if (safeLayerId === 'satellite') {
    return {
      id: 'satellite',
      url: config.satellite.tileUrl,
      options: {
        attribution: config.satellite.attribution,
        minZoom: config.minZoom,
        maxZoom: config.satellite.maxZoom,
        maxNativeZoom: config.satellite.maxNativeZoom,
      },
    };
  }

  return {
    id: 'osm',
    url: config.tileUrl,
    options: {
      attribution: config.attribution,
      minZoom: config.minZoom,
      maxZoom: config.maxZoom,
    },
  };
}

/**
 * Remove listeners e desacopla uma tile layer anterior do mapa de forma segura,
 * preservando compatibilidade com ambientes de teste com mocks mínimos.
 */
export function detachBaseTileLayer(
  map: L.Map | null,
  layer: L.TileLayer | null,
  handlers: TileLayerHandlers | null
): void {
  if (!layer) {
    return;
  }

  if (handlers && typeof layer.off === 'function') {
    layer.off('tileerror', handlers.tileerror);
    layer.off('tileload', handlers.tileload);
  }

  if (!map || typeof map.removeLayer !== 'function') {
    return;
  }

  if (typeof map.hasLayer === 'function') {
    if (map.hasLayer(layer)) {
      map.removeLayer(layer);
    }
    return;
  }

  map.removeLayer(layer);
}

/**
 * Cria, associa listeners e adiciona uma camada base ao mapa Leaflet,
 * sincronizando maxZoom e mantendo a camada no fundo da pilha cartográfica.
 */
export function attachBaseTileLayer(
  leaflet: typeof L,
  map: L.Map,
  spec: MapTileLayerSpec,
  handlers: TileLayerHandlers
): L.TileLayer {
  const tileLayer = leaflet.tileLayer(spec.url, spec.options);

  tileLayer.on('tileerror', handlers.tileerror);
  tileLayer.on('tileload', handlers.tileload);

  if (
    typeof spec.options.maxZoom === 'number' &&
    typeof map.setMaxZoom === 'function'
  ) {
    map.setMaxZoom(spec.options.maxZoom);
  }

  tileLayer.addTo(map);

  if (typeof tileLayer.bringToBack === 'function') {
    tileLayer.bringToBack();
  }

  return tileLayer;
}

/**
 * Realiza a troca simétrica de camada base sem recriar o mapa,
 * preservando zoom, centro, filtros, clusters e popups abertos.
 */
export function swapLeafletBaseLayer({
  leaflet,
  map,
  currentLayer,
  currentHandlers,
  nextLayerId,
  config,
  onTileError,
  onTileLoad,
}: SwapBaseLayerParams): SwapBaseLayerResult {
  detachBaseTileLayer(map, currentLayer, currentHandlers);

  const spec = resolveBaseLayerSpec(nextLayerId, config);
  const handlers: TileLayerHandlers = {
    tileerror: onTileError,
    tileload: onTileLoad,
  };
  const tileLayer = attachBaseTileLayer(leaflet, map, spec, handlers);

  return {
    layerId: spec.id,
    tileLayer,
    handlers,
    spec,
  };
}
