import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { authApi } from './api/auth';
import { ApiError } from './api/http';

vi.mock('./api/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./api/auth')>();
  return {
    ...actual,
    authApi: {
      me: vi.fn(),
      register: vi.fn(),
      login: vi.fn(),
      logout: vi.fn(),
    },
  };
});

const mockedAuth = vi.mocked(authApi);

describe('App routing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedAuth.me.mockRejectedValue(
      new ApiError('Требуется вход', { status: 401 }),
    );
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    window.history.replaceState({}, '', '/');
    document.title = 'Список задач';
    document.getElementById('page-jsonld')?.remove();
  });

  it('на / показывает лендинг с CTA на /app и SEO-разметкой', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Меньше в голове\.\s*Больше сделано\./,
      }),
    ).toBeInTheDocument();

    const ctaLinks = screen.getAllByRole('link', { name: 'Начать список' });
    expect(ctaLinks.length).toBeGreaterThanOrEqual(3);
    for (const link of ctaLinks) {
      expect(link).toHaveAttribute('href', '/app');
    }

    expect(document.title).toContain('простой личный планировщик дел');
    expect(
      document.querySelector('meta[name="robots"]'),
    ).toHaveAttribute('content', 'index, follow');
    expect(document.getElementById('page-jsonld')).toBeInTheDocument();
  });

  it('на /app без сессии показывает регистрацию и закрывает страницу от индексации', async () => {
    window.history.replaceState({}, '', '/app');

    render(<App />);

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /Спокойно\.\s*По списку\./,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Зарегистрироваться' }),
    ).toBeInTheDocument();
    expect(mockedAuth.me).toHaveBeenCalledTimes(1);
    expect(document.title).toBe('Мой список — Список задач');
    expect(
      document.querySelector('meta[name="robots"]'),
    ).toHaveAttribute('content', 'noindex, nofollow');
    expect(document.getElementById('page-jsonld')).toBeNull();
  });

  it('открывает /app/ со слешем на конце', async () => {
    window.history.replaceState({}, '', '/app/');

    render(<App />);

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /Спокойно\.\s*По списку\./,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Зарегистрироваться' }),
    ).toBeInTheDocument();
  });

  it('переключает страницы при изменении истории браузера', async () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { level: 1, name: /Меньше в голове/ }),
    ).toBeInTheDocument();

    act(() => {
      window.history.pushState({}, '', '/app');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(
      await screen.findByRole('button', { name: 'Зарегистрироваться' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Мой список — Список задач');
    expect(document.getElementById('page-jsonld')).toBeNull();

    act(() => {
      window.history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(
      screen.getByRole('heading', { level: 1, name: /Меньше в голове/ }),
    ).toBeInTheDocument();
    expect(document.title).toContain('личный планировщик');
    expect(document.getElementById('page-jsonld')).toBeInTheDocument();
  });
});
