import { describe, expect, it } from 'vitest';
import { databaseIdentity, resolveDatabaseUrl } from '../../../lib/db/database-url';

const production = {
  TIDB_HOST: 'example.tidbcloud.com', TIDB_PORT: '4000', TIDB_USER: 'parent.root',
  TIDB_PASSWORD: 'test-%@:/?#', TIDB_DATABASE: 'nascentes',
};

describe('Conexão TiDB por ambiente', () => {
  it('mantém a configuração MySQL local', () => {
    const url = 'mysql://test:local@localhost:3307/test';
    expect(resolveDatabaseUrl({ DATABASE_URL: url })).toBe(url);
  });
  it('exige uma configuração completa sem revelar os valores', () => {
    expect(() => resolveDatabaseUrl({ TIDB_HOST: 'example', TIDB_PASSWORD: 'confidential' })).toThrow('Configuração TiDB incompleta');
    expect(() => resolveDatabaseUrl({})).toThrow('DATABASE_URL');
  });
  it('usa as credenciais da branch, mesmo havendo DATABASE_URL global', () => {
    const url = new URL(resolveDatabaseUrl({ ...production, DATABASE_URL: 'mysql://obsolete@localhost/db', VERCEL_ENV: 'production' }));
    expect(url.hostname).toBe(production.TIDB_HOST);
    expect(decodeURIComponent(url.password)).toBe(production.TIDB_PASSWORD);
    expect(url.searchParams.get('ssl')).toBe('true');
    expect(url.searchParams.get('sslaccept')).toBe('strict');
    expect(url.searchParams.get('connectionLimit')).toBe('5');
  });
  it('bloqueia Preview que herdou as credenciais de produção', () => {
    expect(() => resolveDatabaseUrl({ ...production, VERCEL_ENV: 'preview', TIDB_PRODUCTION_IDENTITY_SHA256: databaseIdentity(production) })).toThrow('Preview bloqueado');
  });
  it('bloqueia Preview enquanto a identidade de produção não foi configurada', () => {
    expect(() => resolveDatabaseUrl({ ...production, VERCEL_ENV: 'preview' })).toThrow('Preview bloqueado');
  });
  it('permite Preview com uma conta TiDB isolada', () => {
    const url = new URL(resolveDatabaseUrl({ ...production, TIDB_USER: 'develop.root', VERCEL_ENV: 'preview', TIDB_PRODUCTION_IDENTITY_SHA256: databaseIdentity(production) }));
    expect(url.username).toBe('develop.root');
  });
  it('bloqueia a URL principal quando a integração usa o modo Prisma', () => {
    const url = resolveDatabaseUrl({ ...production, VERCEL_ENV: 'production' });
    expect(() => resolveDatabaseUrl({ DATABASE_URL: url, VERCEL_ENV: 'preview', TIDB_PRODUCTION_IDENTITY_SHA256: databaseIdentity(production) })).toThrow('Preview bloqueado');
  });
  it('aplica TLS e isolamento à URL de uma branch no modo Prisma', () => {
    const url = new URL(resolveDatabaseUrl({ DATABASE_URL: 'mysql://develop.root:password@example.tidbcloud.com:4000/nascentes?sslaccept=strict', VERCEL_ENV: 'preview', TIDB_PRODUCTION_IDENTITY_SHA256: databaseIdentity(production) }));
    expect(url.searchParams.get('ssl')).toBe('true');
    expect(url.searchParams.get('connectionLimit')).toBe('5');
    expect(url.username).toBe('develop.root');
  });
});
