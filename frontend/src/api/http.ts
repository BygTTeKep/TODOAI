const rawBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api';
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '') || '/api';

const NETWORK_ERROR_MESSAGE =
  'Не удалось связаться с сервером. Проверьте подключение и попробуйте ещё раз.';
const UNKNOWN_ERROR_MESSAGE = 'Что-то пошло не так. Попробуйте ещё раз.';

export class ApiError extends Error {
  readonly status?: number;

  constructor(message: string, options?: { status?: number; cause?: unknown }) {
    super(message, { cause: options?.cause });
    this.name = 'ApiError';
    this.status = options?.status;
  }
}

function extractServerMessage(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null) {
    return null;
  }

  const { message } = payload as { message?: unknown };

  if (typeof message === 'string' && message.trim()) {
    return message.trim();
  }

  if (Array.isArray(message)) {
    const firstMessage = message.find(
      (item): item is string => typeof item === 'string' && item.trim().length > 0,
    );
    return firstMessage ? firstMessage.trim() : null;
  }

  return null;
}

function defaultMessageForStatus(status: number): string {
  if (status === 400) {
    return 'Проверьте введённые данные и попробуйте ещё раз.';
  }
  if (status === 401) {
    return 'Требуется вход. Войдите в аккаунт ещё раз.';
  }
  if (status === 404) {
    return 'Сервер не нашёл запрошенный ресурс. Возможно, приложение обновляется — попробуйте ещё раз чуть позже.';
  }
  if (status === 409) {
    return 'Такие данные уже используются.';
  }
  if (status >= 500) {
    return 'Сервер не смог обработать запрос. Попробуйте ещё раз чуть позже.';
  }
  return 'Не удалось выполнить запрос. Попробуйте ещё раз.';
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      credentials: 'include',
      ...init,
      headers,
    });
  } catch (error) {
    throw new ApiError(NETWORK_ERROR_MESSAGE, { cause: error });
  }

  if (!response.ok) {
    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    throw new ApiError(
      extractServerMessage(payload) ?? defaultMessageForStatus(response.status),
      { status: response.status },
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  try {
    return (await response.json()) as T;
  } catch (error) {
    throw new ApiError(
      'Сервер вернул некорректный ответ. Попробуйте ещё раз.',
      { cause: error },
    );
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return UNKNOWN_ERROR_MESSAGE;
}
