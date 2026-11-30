/**
 * Nascentes do Cariri — Teste de Integração Backend: Logout, Revogação Persistida e Proxy no MySQL (Task-32 / CT-BE-02)
 *
 * Valida o ciclo completo POST /api/admin/auth/login -> POST /api/admin/auth/logout -> bloqueio pós-logout,
 * isolamento multi-sessão no MySQL, proteção CSRF Same-Origin, expiração dupla de cookies e cabeçalhos no-store no Proxy.
 */

import 'dotenv/config';
import { NextRequest } from 'next/server';
import { afterAll, describe, expect, it } from 'vitest';
import { POST as loginPOST } from '@/app/api/admin/auth/login/route';
import { POST as logoutPOST } from '@/app/api/admin/auth/logout/route';
import { GET as meGET } from '@/app/api/admin/auth/me/route';
import { GET as importacoesGET } from '@/app/api/admin/importacoes/route';
import { GET as resumoGET } from '@/app/api/admin/resumo/route';
import { SESSION_COOKIE_NAMES, extractSessionToken } from '@/config/session-cookies';
import { prisma } from '@/lib/db/prisma';
import {
  createAdminSessionToken,
  hashSessionId,
  verifyAdminSessionToken,
} from '@/lib/security/admin-guard';
import { hashPassword } from '@/lib/security/password';
import {
  AUTH_ERROR_CODES,
  hashRateLimitKey,
  logoutResponseSchema,
} from '@/modules/auth';
import { proxy } from '@/proxy';

describe('CT-BE-02 - Integração Logout Administrativo, Revogação no MySQL e Guardas de Proxy', () => {
  const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const createdUserIds: number[] = [];
  const trackedRateLimitHashes = new Set<string>();

  function trackRateLimit(email: string, clientIp: string): void {
    trackedRateLimitHashes.add(hashRateLimitKey('email', email));
    trackedRateLimitHashes.add(hashRateLimitKey('ip', clientIp));
  }

  async function createAndAuthenticateAdmin(label: string, clientIp: string) {
    const email = `task32_logout_${label}_${uniqueSuffix}@ufca.edu.br`;
    const rawPassword = 'SenhaLogoutIntegracao#2026';
    trackRateLimit(email, clientIp);

    const passwordHash = await hashPassword(rawPassword);
    const admin = await prisma.usuario.create({
      data: {
        nome: `Admin Logout ${label}`,
        email,
        passwordHash,
        ativo: true,
      },
    });
    createdUserIds.push(admin.id);

    const loginRes = await loginPOST(
      new NextRequest('http://localhost:3000/api/admin/auth/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': clientIp,
        },
        body: JSON.stringify({ email, password: rawPassword }),
      })
    );

    expect(loginRes.status).toBe(200);
    const setCookieHeader = loginRes.headers.get('set-cookie');
    const token = extractSessionToken(setCookieHeader);
    expect(token).toBeTruthy();

    const verified = verifyAdminSessionToken(token!);
    expect(verified).not.toBeNull();

    return {
      admin,
      email,
      rawPassword,
      token: token!,
      sid: verified!.sid,
      cookieHeader: `${SESSION_COOKIE_NAMES.DEVELOPMENT}=${token!}`,
    };
  }

  afterAll(async () => {
    const hashList = Array.from(trackedRateLimitHashes);
    if (hashList.length > 0) {
      await prisma.tentativaLogin.deleteMany({
        where: { chaveHash: { in: hashList } },
      });
    }

    if (createdUserIds.length > 0) {
      await prisma.sessao.deleteMany({
        where: { usuarioId: { in: createdUserIds } },
      });
      await prisma.usuario.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
  });

  it('deve revogar a sessão no MySQL, expirar ambos os cookies (__Host- e dev) e bloquear reutilização pós-logout', async () => {
    const { token, sid, cookieHeader } = await createAndAuthenticateAdmin(
      'ciclo',
      '198.51.100.71'
    );

    // Antes do logout: sessão válida em /me e /resumo
    const meBefore = await meGET(
      new NextRequest('http://localhost:3000/api/admin/auth/me', {
        headers: { cookie: cookieHeader },
      })
    );
    expect(meBefore.status).toBe(200);

    const resumoBefore = await resumoGET(
      new NextRequest('http://localhost:3000/api/admin/resumo', {
        headers: { cookie: cookieHeader },
      })
    );
    expect(resumoBefore.status).toBe(200);

    // Logout oficial com mesma origem
    const logoutRes = await logoutPOST(
      new NextRequest('http://localhost:3000/api/admin/auth/logout', {
        method: 'POST',
        headers: {
          origin: 'http://localhost:3000',
          'sec-fetch-site': 'same-origin',
          cookie: cookieHeader,
        },
      })
    );
    const logoutBody = (await logoutRes.json()) as Record<string, unknown>;
    const setCookies = logoutRes.headers.getSetCookie();

    expect(logoutRes.status).toBe(200);
    expect(logoutResponseSchema.safeParse(logoutBody).success).toBe(true);
    expect(logoutBody).toEqual({ loggedOut: true });
    expect(logoutRes.headers.get('cache-control')).toContain('no-store');
    expect(logoutRes.headers.get('pragma')).toBe('no-cache');
    expect(logoutRes.headers.get('referrer-policy')).toBe('no-referrer');

    expect(setCookies).toHaveLength(2);
    expect(
      setCookies.some(
        (c) =>
          c.startsWith(`${SESSION_COOKIE_NAMES.PRODUCTION}=`) &&
          c.includes('Max-Age=0') &&
          c.includes('Secure')
      )
    ).toBe(true);
    expect(
      setCookies.some(
        (c) =>
          c.startsWith(`${SESSION_COOKIE_NAMES.DEVELOPMENT}=`) &&
          c.includes('Max-Age=0') &&
          !c.includes('Secure')
      )
    ).toBe(true);

    // Verificação direta no MySQL: revokedAt preenchido
    const dbSession = await prisma.sessao.findUnique({
      where: { tokenHash: hashSessionId(sid) },
    });
    expect(dbSession).not.toBeNull();
    expect(dbSession?.revokedAt).toBeInstanceOf(Date);

    // Reutilização do token revogado deve ser bloqueada em todas as APIs protegidas
    for (const [handler, url] of [
      [meGET, 'http://localhost:3000/api/admin/auth/me'],
      [resumoGET, 'http://localhost:3000/api/admin/resumo'],
      [importacoesGET, 'http://localhost:3000/api/admin/importacoes'],
    ] as const) {
      const res = await handler(
        new NextRequest(url, {
          headers: {
            cookie: `${SESSION_COOKIE_NAMES.DEVELOPMENT}=${token}`,
          },
        })
      );
      const body = (await res.json()) as { code: string };
      expect(res.status).toBe(401);
      expect(body.code).toBe(AUTH_ERROR_CODES.UNAUTHORIZED);
      expect(res.headers.get('cache-control')).toContain('no-store');
    }
  });

  it('deve revogar apenas a sessão atual no MySQL mantendo outras sessões simultâneas ativas', async () => {
    const clientIp = '198.51.100.72';
    const sessionA = await createAndAuthenticateAdmin('multi', clientIp);

    // Segundo login do mesmo administrador (Sessão B em outro navegador/dispositivo)
    const secondLoginRes = await loginPOST(
      new NextRequest('http://localhost:3000/api/admin/auth/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': clientIp,
        },
        body: JSON.stringify({
          email: sessionA.email,
          password: sessionA.rawPassword,
        }),
      })
    );
    expect(secondLoginRes.status).toBe(200);
    const tokenB = extractSessionToken(secondLoginRes.headers.get('set-cookie'));
    expect(tokenB).toBeTruthy();
    const sidB = verifyAdminSessionToken(tokenB!)!.sid;
    expect(sidB).not.toBe(sessionA.sid);

    // Logout apenas na Sessão A
    const logoutARes = await logoutPOST(
      new NextRequest('http://localhost:3000/api/admin/auth/logout', {
        method: 'POST',
        headers: {
          origin: 'http://localhost:3000',
          cookie: sessionA.cookieHeader,
        },
      })
    );
    expect(logoutARes.status).toBe(200);

    const [dbSessionA, dbSessionB] = await Promise.all([
      prisma.sessao.findUnique({ where: { tokenHash: hashSessionId(sessionA.sid) } }),
      prisma.sessao.findUnique({ where: { tokenHash: hashSessionId(sidB) } }),
    ]);

    expect(dbSessionA?.revokedAt).toBeInstanceOf(Date);
    expect(dbSessionB?.revokedAt).toBeNull();

    // Sessão A bloqueada, Sessão B segue ativa
    const meA = await meGET(
      new NextRequest('http://localhost:3000/api/admin/auth/me', {
        headers: { cookie: sessionA.cookieHeader },
      })
    );
    expect(meA.status).toBe(401);

    const meB = await meGET(
      new NextRequest('http://localhost:3000/api/admin/auth/me', {
        headers: { cookie: `${SESSION_COOKIE_NAMES.DEVELOPMENT}=${tokenB!}` },
      })
    );
    expect(meB.status).toBe(200);
  });

  it('deve rejeitar logout cross-site com 403 FORBIDDEN_CROSS_ORIGIN sem revogar a sessão no MySQL', async () => {
    const { sid, cookieHeader } = await createAndAuthenticateAdmin(
      'csrf',
      '198.51.100.73'
    );

    const hostileRequests = [
      new NextRequest('http://localhost:3000/api/admin/auth/logout', {
        method: 'POST',
        headers: {
          origin: 'https://evil.example',
          cookie: cookieHeader,
        },
      }),
      new NextRequest('http://localhost:3000/api/admin/auth/logout', {
        method: 'POST',
        headers: {
          'sec-fetch-site': 'cross-site',
          cookie: cookieHeader,
        },
      }),
    ];

    for (const req of hostileRequests) {
      const res = await logoutPOST(req);
      const body = (await res.json()) as { code: string };

      expect(res.status).toBe(403);
      expect(body.code).toBe(AUTH_ERROR_CODES.FORBIDDEN_CROSS_ORIGIN);
      expect(res.headers.getSetCookie()).toHaveLength(0);
    }

    const dbSession = await prisma.sessao.findUnique({
      where: { tokenHash: hashSessionId(sid) },
    });
    expect(dbSession?.revokedAt).toBeNull();

    const meStillValid = await meGET(
      new NextRequest('http://localhost:3000/api/admin/auth/me', {
        headers: { cookie: cookieHeader },
      })
    );
    expect(meStillValid.status).toBe(200);
  });

  it('deve integrar Proxy + Logout idempotente (cookie vencido) e aplicar no-store nas 4 páginas protegidas', async () => {
    const expiredToken = createAdminSessionToken({
      userId: 999,
      email: 'expirado@ufca.edu.br',
      expiresInSeconds: -120,
    });

    // Proxy isenta /api/admin/auth/logout mesmo com cookie vencido
    const logoutReq = new NextRequest('http://localhost:3000/api/admin/auth/logout', {
      method: 'POST',
      headers: {
        origin: 'http://localhost:3000',
        cookie: `${SESSION_COOKIE_NAMES.DEVELOPMENT}=${expiredToken}`,
      },
    });
    const proxyLogoutRes = proxy(logoutReq);
    expect(proxyLogoutRes.status).toBe(200);
    expect(proxyLogoutRes.headers.get('x-middleware-next')).toBe('1');

    // Handler limpa cookies idempotentemente mesmo com token já expirado
    const logoutRes = await logoutPOST(logoutReq);
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers.getSetCookie()).toHaveLength(2);

    // Proxy redireciona página com cookie vencido informando ?motivo=sessao_expirada
    const expiredPageRes = proxy(
      new NextRequest('http://localhost:3000/admin/importacoes/historico', {
        headers: {
          cookie: `${SESSION_COOKIE_NAMES.DEVELOPMENT}=${expiredToken}`,
        },
      })
    );
    expect(expiredPageRes.status).toBe(307);
    expect(expiredPageRes.headers.get('location')).toBe(
      'http://localhost:3000/admin/login?next=%2Fadmin%2Fimportacoes%2Fhistorico&motivo=sessao_expirada'
    );

    // Proxy aplica Cache-Control: no-store em todas as 4 rotas administrativas autenticadas
    const validToken = createAdminSessionToken({
      userId: 1,
      email: 'admin@ufca.edu.br',
    });
    for (const protectedPath of [
      '/admin',
      '/admin/importacoes',
      '/admin/importacoes/historico',
      '/admin/importacoes/1',
    ]) {
      const pageRes = proxy(
        new NextRequest(`http://localhost:3000${protectedPath}`, {
          headers: {
            cookie: `${SESSION_COOKIE_NAMES.DEVELOPMENT}=${validToken}`,
          },
        })
      );
      expect(pageRes.status).toBe(200);
      expect(pageRes.headers.get('x-middleware-next')).toBe('1');
      expect(pageRes.headers.get('cache-control')).toContain('no-store');
      expect(pageRes.headers.get('pragma')).toBe('no-cache');
    }

    // Rota legada removida /api/admin/dev-session permanece bloqueada no Proxy
    const legacyDevRes = proxy(
      new NextRequest('http://localhost:3000/api/admin/dev-session?token=abc')
    );
    expect(legacyDevRes.status).toBe(401);
  });
});
