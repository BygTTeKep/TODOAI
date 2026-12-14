import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authApi, type AuthUser } from './auth';

const user: AuthUser = { id: 'user-1', login: 'alex' };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('authApi', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('проверяет текущую сессию через GET /auth/me с cookie', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }));

    await expect(authApi.me()).resolves.toEqual(user);

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/auth/me');
    expect(init?.credentials).toBe('include');
  });

  it('регистрирует пользователя через POST /auth/register', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }, 201));

    await expect(
      authApi.register({
        login: 'alex',
        password: 'secret123',
        passwordConfirm: 'secret123',
      }),
    ).resolves.toEqual(user);

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/auth/register');
    expect(init?.method).toBe('POST');
    expect(init?.credentials).toBe('include');
    expect(init?.body).toBe(
      JSON.stringify({
        login: 'alex',
        password: 'secret123',
        passwordConfirm: 'secret123',
      }),
    );
  });

  it('выполняет вход через POST /auth/login', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }));

    await expect(
      authApi.login({ login: 'alex', password: 'secret123' }),
    ).resolves.toEqual(user);

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/auth/login');
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(
      JSON.stringify({ login: 'alex', password: 'secret123' }),
    );
  });

  it('выходит из аккаунта через POST /auth/logout', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(authApi.logout()).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/auth/logout');
    expect(init?.method).toBe('POST');
    expect(init?.credentials).toBe('include');
  });
});
