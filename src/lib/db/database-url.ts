import { createHash } from 'node:crypto';

type DatabaseEnvironment = Readonly<Record<string, string | undefined>>;
const TIDB_KEYS = ['TIDB_HOST', 'TIDB_PORT', 'TIDB_USER', 'TIDB_PASSWORD', 'TIDB_DATABASE'] as const;

/** Identifies a database account without logging credentials. */
export function databaseIdentity(source: DatabaseEnvironment): string {
  return createHash('sha256')
    .update(JSON.stringify([source.TIDB_HOST, source.TIDB_PORT, source.TIDB_USER, source.TIDB_DATABASE]))
    .digest('hex');
}

function assertPreviewIsolation(source: DatabaseEnvironment, identity: string): void {
  if (source.VERCEL_ENV && source.VERCEL_ENV !== 'production') {
    const productionIdentity = source.TIDB_PRODUCTION_IDENTITY_SHA256;
    if (!productionIdentity || identity === productionIdentity) {
      throw new Error('Preview bloqueado: o TiDB deve fornecer credenciais isoladas de produção.');
    }
  }
}

/** Prefer environment-specific TiDB credentials over a project-wide connection URL. */
export function resolveDatabaseUrl(source: DatabaseEnvironment = process.env): string {
  if (TIDB_KEYS.some((key) => source[key])) {
    if (TIDB_KEYS.some((key) => !source[key])) {
      throw new Error('Configuração TiDB incompleta. Confira as variáveis TIDB_* do ambiente.');
    }

    assertPreviewIsolation(source, databaseIdentity(source));

    const url = new URL('mysql://localhost');
    url.hostname = source.TIDB_HOST!;
    url.port = source.TIDB_PORT!;
    url.username = encodeURIComponent(source.TIDB_USER!);
    url.password = encodeURIComponent(source.TIDB_PASSWORD!);
    url.pathname = `/${encodeURIComponent(source.TIDB_DATABASE!)}`;
    // Prisma CLI and the MariaDB runtime adapter use different TLS options.
    url.searchParams.set('sslaccept', 'strict');
    url.searchParams.set('ssl', 'true');
    url.searchParams.set('connectionLimit', '5');
    url.searchParams.set('connectTimeout', '10000');
    url.searchParams.set('acquireTimeout', '10000');
    return url.toString();
  }

  if (!source.DATABASE_URL) {
    throw new Error('DATABASE_URL ou as credenciais TIDB_* devem ser configuradas.');
  }
  if (source.VERCEL_ENV || source.DATABASE_URL.includes('sslaccept=strict')) {
    const url = new URL(source.DATABASE_URL);
    assertPreviewIsolation(source, databaseIdentity({
      TIDB_HOST: url.hostname, TIDB_PORT: url.port || '3306',
      TIDB_USER: decodeURIComponent(url.username),
      TIDB_DATABASE: decodeURIComponent(url.pathname.slice(1)),
    }));
    if (url.searchParams.get('sslaccept') === 'strict') {
      url.searchParams.set('ssl', 'true');
      url.searchParams.set('connectionLimit', '5');
    }
    return url.toString();
  }
  return source.DATABASE_URL;
}
