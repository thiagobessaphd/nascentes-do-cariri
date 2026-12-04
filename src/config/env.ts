import { z } from 'zod';
import { resolveDatabaseUrl } from '../lib/db/database-url';

const DEFAULT_SATELLITE_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const DEFAULT_SATELLITE_ATTRIBUTION =
  'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, GIS User Community';

function preprocessEmptyToUndefined(value: unknown): unknown {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined;
  }
  return value;
}

function preprocessStrictBoolean(value: unknown): unknown {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === '') {
      return undefined;
    }
    if (normalized === 'true' || normalized === '1') {
      return true;
    }
    if (normalized === 'false' || normalized === '0') {
      return false;
    }
  }
  return value;
}

const envSchema = z
  .object({
    // Ambiente
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

    // Banco de Dados
    DATABASE_URL: z.string().url("A URL do banco de dados deve ser uma URL válida"),

    // Domínio e Aplicação
    APP_URL: z.string().url("A URL da aplicação deve ser válida"),

    // Sessão / Autenticação
    AUTH_URL: z.string().url("A URL de autenticação deve ser válida"),
    AUTH_SECRET: z.string().min(32, "O segredo de autenticação deve ter no mínimo 32 caracteres"),

    // Upload e Storage
    MAX_UPLOAD_SIZE_BYTES: z.coerce.number().positive().default(5242880), // 5MB padrão
    BLOB_READ_WRITE_TOKEN: z.string().optional(), // Vercel Blob (Opcional até habilitar funcionalidade)

    // Tiles do Mapa
    NEXT_PUBLIC_TILE_URL: z.string().url("A URL do servidor de tiles deve ser válida"),
    NEXT_PUBLIC_TILE_ATTRIBUTION: z.string().min(1, "A atribuição do mapa é obrigatória"),
    NEXT_PUBLIC_TILE_MAX_ZOOM: z.coerce.number().positive().default(19),

    // Camada Opcional de Satélite (Esri World Imagery padrão)
    NEXT_PUBLIC_MAP_SATELLITE_ENABLED: z.preprocess(
      preprocessStrictBoolean,
      z.boolean().default(true)
    ),
    NEXT_PUBLIC_MAP_SATELLITE_TILE_URL: z.preprocess(
      preprocessEmptyToUndefined,
      z
        .string()
        .url("A URL do servidor de satélite deve ser uma URL válida")
        .refine((url) => url.startsWith('https://'), {
          message: "A URL do servidor de satélite deve utilizar HTTPS",
        })
        .default(DEFAULT_SATELLITE_TILE_URL)
    ),
    NEXT_PUBLIC_MAP_SATELLITE_ATTRIBUTION: z.preprocess(
      preprocessEmptyToUndefined,
      z.string().min(1).default(DEFAULT_SATELLITE_ATTRIBUTION)
    ),
    NEXT_PUBLIC_MAP_SATELLITE_MAX_NATIVE_ZOOM: z.preprocess(
      preprocessEmptyToUndefined,
      z.coerce.number().int().min(1).max(22).default(17)
    ),
    NEXT_PUBLIC_MAP_SATELLITE_MAX_ZOOM: z.preprocess(
      preprocessEmptyToUndefined,
      z.coerce.number().int().min(1).max(22).default(19)
    ),

    // Mapa Padrão
    NEXT_PUBLIC_MAP_DEFAULT_LAT: z.coerce.number().min(-90).max(90).default(-7.23456789),
    NEXT_PUBLIC_MAP_DEFAULT_LNG: z.coerce.number().min(-180).max(180).default(-39.12345678),
    NEXT_PUBLIC_MAP_DEFAULT_ZOOM: z.coerce.number().positive().default(10),
  })
  .refine(
    (data) =>
      data.NEXT_PUBLIC_MAP_SATELLITE_MAX_NATIVE_ZOOM <=
      data.NEXT_PUBLIC_MAP_SATELLITE_MAX_ZOOM,
    {
      message:
        "NEXT_PUBLIC_MAP_SATELLITE_MAX_NATIVE_ZOOM deve ser menor ou igual a NEXT_PUBLIC_MAP_SATELLITE_MAX_ZOOM",
      path: ['NEXT_PUBLIC_MAP_SATELLITE_MAX_NATIVE_ZOOM'],
    }
  );

const databaseUrl = process.env.TIDB_HOST || process.env.DATABASE_URL ? resolveDatabaseUrl() : undefined;
const _env = envSchema.safeParse({ ...process.env, DATABASE_URL: databaseUrl });

const isBuildPhase = process.env.npm_lifecycle_event === 'build';

if (!_env.success) {
  console.error('Erro na validação das variáveis de ambiente:', _env.error.format());

  if (!isBuildPhase) {
    throw new Error('Variáveis de ambiente inválidas. A aplicação não pode iniciar.');
  }
}

export const env = _env.success ? _env.data : (process.env as unknown as z.infer<typeof envSchema>);
