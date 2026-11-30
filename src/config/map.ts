import { z } from "zod";
import { CARIRI_BOUNDS } from "@/lib/domain/nascente";

/**
 * Delimitação retangular padrão (Bounding Box) da macrorregião do Cariri para o mapa.
 * Formato compatível com LatLngBoundsExpression do Leaflet: [[minLat, minLng], [maxLat, maxLng]].
 */
export const DEFAULT_CARIRI_BOUNDS = [
  [CARIRI_BOUNDS.MIN_LAT, CARIRI_BOUNDS.MIN_LNG],
  [CARIRI_BOUNDS.MAX_LAT, CARIRI_BOUNDS.MAX_LNG],
] as const;

const DEFAULT_SATELLITE_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const DEFAULT_SATELLITE_ATTRIBUTION =
  "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, GIS User Community";

function normalizeOptionalEnvString(rawValue: string | undefined): string | undefined {
  if (rawValue === undefined) {
    return undefined;
  }
  const trimmed = rawValue.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseOptionalEnvNumber(rawValue: string | undefined): number | undefined {
  const normalized = normalizeOptionalEnvString(rawValue);
  if (normalized === undefined) {
    return undefined;
  }
  return Number(normalized);
}

function parseOptionalStrictBoolean(
  rawValue: string | undefined
): boolean | string | undefined {
  const normalized = normalizeOptionalEnvString(rawValue)?.toLowerCase();
  if (normalized === undefined) {
    return undefined;
  }
  if (normalized === "true" || normalized === "1") {
    return true;
  }
  if (normalized === "false" || normalized === "0") {
    return false;
  }
  return normalized;
}

const clientMapSchema = z.object({
  tileUrl: z.string().url().default("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"),
  attribution: z
    .string()
    .min(1)
    .default("&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a> contributors"),
  minZoom: z.number().int().nonnegative().default(6),
  maxZoom: z.number().int().positive().default(19),
  defaultLat: z.number().min(-90).max(90).default(-7.23456789),
  defaultLng: z.number().min(-180).max(180).default(-39.12345678),
  defaultZoom: z.number().int().positive().default(10),
})
  .refine((data) => data.minZoom <= data.maxZoom, {
    message: "minZoom deve ser menor ou igual a maxZoom",
  });

const satelliteConfigSchema = z
  .object({
    enabled: z.boolean().default(true),
    tileUrl: z
      .string()
      .url()
      .refine((url) => url.startsWith("https://"), {
        message: "A URL do servidor de satélite deve utilizar HTTPS",
      })
      .default(DEFAULT_SATELLITE_TILE_URL),
    attribution: z.string().min(1).default(DEFAULT_SATELLITE_ATTRIBUTION),
    maxNativeZoom: z.number().int().min(1).max(22).default(17),
    maxZoom: z.number().int().min(1).max(22).default(19),
  })
  .refine((data) => data.maxNativeZoom <= data.maxZoom, {
    message: "maxNativeZoom do satélite deve ser menor ou igual a maxZoom",
  });

export type SatelliteMapConfig = z.infer<typeof satelliteConfigSchema>;

export const DEFAULT_SATELLITE_CONFIG: SatelliteMapConfig = {
  enabled: true,
  tileUrl: DEFAULT_SATELLITE_TILE_URL,
  attribution: DEFAULT_SATELLITE_ATTRIBUTION,
  maxNativeZoom: 17,
  maxZoom: 19,
};

export type MapConfig = z.infer<typeof clientMapSchema> & {
  readonly caririBounds: typeof DEFAULT_CARIRI_BOUNDS;
  readonly satellite: SatelliteMapConfig;
};

const DEFAULT_BASE_MAP_CONFIG: z.infer<typeof clientMapSchema> = {
  tileUrl: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution: "&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a> contributors",
  minZoom: 6,
  maxZoom: 19,
  defaultLat: -7.23456789,
  defaultLng: -39.12345678,
  defaultZoom: 10,
};

const parsedConfig = clientMapSchema.safeParse({
  tileUrl: normalizeOptionalEnvString(process.env.NEXT_PUBLIC_TILE_URL),
  attribution: normalizeOptionalEnvString(process.env.NEXT_PUBLIC_TILE_ATTRIBUTION),
  minZoom: parseOptionalEnvNumber(process.env.NEXT_PUBLIC_TILE_MIN_ZOOM),
  maxZoom: parseOptionalEnvNumber(process.env.NEXT_PUBLIC_TILE_MAX_ZOOM),
  defaultLat: parseOptionalEnvNumber(process.env.NEXT_PUBLIC_MAP_DEFAULT_LAT),
  defaultLng: parseOptionalEnvNumber(process.env.NEXT_PUBLIC_MAP_DEFAULT_LNG),
  defaultZoom: parseOptionalEnvNumber(process.env.NEXT_PUBLIC_MAP_DEFAULT_ZOOM),
});

const parsedSatelliteConfig = satelliteConfigSchema.safeParse({
  enabled: parseOptionalStrictBoolean(process.env.NEXT_PUBLIC_MAP_SATELLITE_ENABLED),
  tileUrl: normalizeOptionalEnvString(process.env.NEXT_PUBLIC_MAP_SATELLITE_TILE_URL),
  attribution: normalizeOptionalEnvString(process.env.NEXT_PUBLIC_MAP_SATELLITE_ATTRIBUTION),
  maxNativeZoom: parseOptionalEnvNumber(process.env.NEXT_PUBLIC_MAP_SATELLITE_MAX_NATIVE_ZOOM),
  maxZoom: parseOptionalEnvNumber(process.env.NEXT_PUBLIC_MAP_SATELLITE_MAX_ZOOM),
});

const resolvedBaseConfig = parsedConfig.success ? parsedConfig.data : DEFAULT_BASE_MAP_CONFIG;
const resolvedSatelliteConfig = parsedSatelliteConfig.success
  ? parsedSatelliteConfig.data
  : DEFAULT_SATELLITE_CONFIG;

export const mapConfig: MapConfig = {
  ...resolvedBaseConfig,
  caririBounds: DEFAULT_CARIRI_BOUNDS,
  satellite: resolvedSatelliteConfig,
};
