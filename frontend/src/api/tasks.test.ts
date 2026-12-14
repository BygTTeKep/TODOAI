import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, getErrorMessage, tasksApi, type Task } from './tasks';

const task: Task = {
  id: '9f1c2c6e-6a1e-4d1e-9d0a-5b8f4f2f7a11',
  title: 'Позвонить в сервис',
  completed: false,
  createdAt: '2026-12-14T11:22:33.456Z',
  updatedAt: '2026-12-14T11:22:33.456Z',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('tasksApi', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('загружает список задач через GET /api/tasks', async () => {
    fetchMock.mockResolvedValue(jsonResponse([task]));

    await expect(tasksApi.list()).resolves.toEqual([task]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/tasks');
  });

  it('создаёт задачу и отправляет JSON с заголовком Content-Type', async () => {
    fetchMock.mockResolvedValue(jsonResponse(task, 201));

    await expect(tasksApi.create('Позвонить в сервис')).resolves.toEqual(task);

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/tasks');
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(JSON.stringify({ title: 'Позвонить в сервис' }));
    expect(new Headers(init?.headers).get('Content-Type')).toBe(
      'application/json',
    );
  });

  it('меняет статус задачи через PATCH с экранированием id', async () => {
    const completed = { ...task, completed: true };
    fetchMock.mockResolvedValue(jsonResponse(completed));

    await expect(tasksApi.setCompleted(task.id, true)).resolves.toEqual(
      completed,
    );

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(`/api/tasks/${task.id}`);
    expect(init?.method).toBe('PATCH');
    expect(init?.body).toBe(JSON.stringify({ completed: true }));
  });

  it('удаляет задачу через DELETE и корректно обрабатывает 204 без тела', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(tasksApi.remove(task.id)).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(`/api/tasks/${task.id}`);
    expect(init?.method).toBe('DELETE');
    expect(new Headers(init?.headers).get('Content-Type')).toBeNull();
  });

  it('превращает первое сообщение сервера из массива в ApiError', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          statusCode: 400,
          error: 'Bad Request',
          message: [
            'Название задачи не может быть пустым',
            'Второе сообщение',
          ],
        },
        400,
      ),
    );

    const error = await tasksApi.create('').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      message: 'Название задачи не может быть пустым',
      status: 400,
    });
    expect(getErrorMessage(error)).toBe('Название задачи не может быть пустым');
  });

  it('использует понятное сообщение по умолчанию, если тело ошибки не JSON', async () => {
    fetchMock.mockResolvedValue(
      new Response('<html>Not Found</html>', { status: 404 }),
    );

    await expect(tasksApi.remove(task.id)).rejects.toMatchObject({
      message:
        'Сервер не нашёл запрошенный ресурс. Возможно, приложение обновляется — попробуйте ещё раз чуть позже.',
      status: 404,
    });
  });

  it('превращает сетевую ошибку в понятное сообщение', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(tasksApi.list()).rejects.toMatchObject({
      message:
        'Не удалось связаться с сервером. Проверьте подключение и попробуйте ещё раз.',
    });
  });

  it('возвращает запасное сообщение для неизвестной ошибки', () => {
    expect(getErrorMessage(new Error('boom'))).toBe(
      'Что-то пошло не так. Попробуйте ещё раз.',
    );
  });
});
