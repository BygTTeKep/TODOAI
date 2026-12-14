import type { ComponentProps } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import TodoApp from './TodoApp';
import { ApiError, tasksApi, type Task } from '../api/tasks';

vi.mock('../api/tasks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/tasks')>();
  return {
    ...actual,
    tasksApi: {
      list: vi.fn(),
      create: vi.fn(),
      setCompleted: vi.fn(),
      remove: vi.fn(),
    },
  };
});

const mockedApi = vi.mocked(tasksApi);

function makeTask(overrides: Partial<Task> & Pick<Task, 'id' | 'title'>): Task {
  const timestamp = '2026-12-14T11:22:33.456Z';
  return {
    completed: false,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  };
}

const callService = makeTask({ id: 'task-1', title: 'Позвонить в сервис' });
const buyBread = makeTask({ id: 'task-2', title: 'Купить хлеб' });
const payInternet = makeTask({
  id: 'task-3',
  title: 'Оплатить интернет',
  completed: true,
});
const visitDoctor = makeTask({
  id: 'task-4',
  title: 'Записаться к врачу',
  completed: true,
});

const serverError = new ApiError(
  'Не удалось связаться с сервером. Проверьте подключение и попробуйте ещё раз.',
);

const currentUser = { id: 'user-1', login: 'alex' };

function renderApp(overrides: Partial<ComponentProps<typeof TodoApp>> = {}) {
  return render(
    <TodoApp user={currentUser} onLogout={vi.fn()} {...overrides} />,
  );
}

function getFilters() {
  return {
    all: screen.getByRole('button', { name: /^Все\s*\d+$/ }),
    active: screen.getByRole('button', { name: /^В работе\s*\d+$/ }),
    completed: screen.getByRole('button', { name: /^Готово\s*\d+$/ }),
  };
}

function getTaskCheckbox(title: string) {
  return screen.getByRole('checkbox', {
    name: new RegExp(`задачу «${title}»`),
  });
}

describe('TodoApp', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedApi.list.mockResolvedValue([]);
  });

  it('показывает логин пользователя и выходит из аккаунта по кнопке', async () => {
    const user = userEvent.setup();
    const onLogout = vi.fn().mockResolvedValue(undefined);
    renderApp({ onLogout });

    await screen.findByText('Список пуст');
    expect(screen.getByText('alex')).toBeInTheDocument();
    expect(document.querySelector('.user-avatar')).toHaveTextContent('A');

    await user.click(
      screen.getByRole('button', { name: 'Выйти из аккаунта' }),
    );
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  it('сообщает о недоступной сессии, если API вернул 401', async () => {
    const onUnauthorized = vi.fn();
    mockedApi.list.mockRejectedValue(
      new ApiError('Требуется вход', { status: 401 }),
    );

    renderApp({ onUnauthorized });

    await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
    expect(
      screen.queryByText('Не удалось загрузить задачи'),
    ).not.toBeInTheDocument();
  });

  it('загружает задачи и показывает счётчики, прогресс и состояния', async () => {
    mockedApi.list.mockResolvedValue([
      callService,
      buyBread,
      payInternet,
      visitDoctor,
    ]);

    renderApp();

    const list = await screen.findByRole('list', { name: 'Задачи' });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(4);
    expect(items[0]).toHaveTextContent('Позвонить в сервис');

    const filters = getFilters();
    expect(filters.all).toHaveTextContent('Все4');
    expect(filters.active).toHaveTextContent('В работе2');
    expect(filters.completed).toHaveTextContent('Готово2');
    expect(filters.all).toHaveAttribute('aria-pressed', 'true');
    expect(filters.active).toHaveAttribute('aria-pressed', 'false');

    expect(screen.getByText('Выполнено 2 из 4')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(
      screen.getByRole('progressbar', { name: 'Прогресс выполнения задач' }),
    ).toHaveAttribute('aria-valuenow', '50');

    expect(getTaskCheckbox('Позвонить в сервис')).not.toBeChecked();
    expect(getTaskCheckbox('Оплатить интернет')).toBeChecked();
  });

  it('показывает пустое состояние, если задач ещё нет', async () => {
    renderApp();

    expect(await screen.findByText('Список пуст')).toBeInTheDocument();
    expect(screen.getByText('Пока пусто')).toBeInTheDocument();
    expect(getFilters().all).toBeEnabled();
    expect(screen.getByPlaceholderText('Что нужно сделать?')).toBeEnabled();
  });

  it('добавляет задачу с обрезанными пробелами и очищает поле', async () => {
    const user = userEvent.setup();
    const created = makeTask({
      id: 'task-new',
      title: 'Позвонить в сервис',
    });
    mockedApi.create.mockResolvedValue(created);

    renderApp();
    await screen.findByText('Список пуст');

    const input = screen.getByPlaceholderText('Что нужно сделать?');
    await user.type(input, '  Позвонить в сервис  ');
    await user.click(screen.getByRole('button', { name: 'Добавить' }));

    expect(mockedApi.create).toHaveBeenCalledWith('Позвонить в сервис');
    expect(await screen.findByText('Позвонить в сервис')).toBeInTheDocument();
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    expect(getFilters().all).toHaveTextContent('Все1');
    expect(getFilters().active).toHaveTextContent('В работе1');
  });

  it('показывает ошибку валидации и не отправляет пустую задачу', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByText('Список пуст');

    const input = screen.getByPlaceholderText('Что нужно сделать?');
    await user.type(input, '   ');
    await user.click(screen.getByRole('button', { name: 'Добавить' }));

    expect(
      await screen.findByText('Введите задачу — хотя бы пару слов.'),
    ).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(mockedApi.create).not.toHaveBeenCalled();
  });

  it('сохраняет введённый текст и показывает ошибку, если сервер не принял задачу', async () => {
    const user = userEvent.setup();
    mockedApi.create.mockRejectedValue(
      new ApiError('Название задачи не может быть пустым'),
    );

    renderApp();
    await screen.findByText('Список пуст');

    const input = screen.getByPlaceholderText('Что нужно сделать?');
    await user.type(input, 'Важная задача');
    await user.click(screen.getByRole('button', { name: 'Добавить' }));

    expect(
      await screen.findByText('Название задачи не может быть пустым'),
    ).toBeInTheDocument();
    expect(input).toHaveValue('Важная задача');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByRole('list', { name: 'Задачи' })).not.toBeInTheDocument();
  });

  it('добавляет задачу по Enter и переключает фильтр на «Все»', async () => {
    const user = userEvent.setup();
    mockedApi.list.mockResolvedValue([payInternet]);
    const created = makeTask({ id: 'task-new', title: 'Позвонить маме' });
    mockedApi.create.mockResolvedValue(created);

    renderApp();
    await screen.findByText('Оплатить интернет');

    await user.click(getFilters().completed);
    expect(
      screen.getByRole('checkbox', { name: /Оплатить интернет/ }),
    ).toBeInTheDocument();

    const input = screen.getByPlaceholderText('Что нужно сделать?');
    await user.type(input, 'Позвонить маме{Enter}');

    expect(await screen.findByText('Позвонить маме')).toBeInTheDocument();
    expect(getFilters().all).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('checkbox', { name: /Оплатить интернет/ }),
    ).toBeInTheDocument();
  });

  it('фильтрует задачи и показывает отдельное пустое состояние для фильтра', async () => {
    const user = userEvent.setup();
    mockedApi.list.mockResolvedValue([callService, payInternet]);

    renderApp();
    await screen.findByText('Позвонить в сервис');

    const filters = getFilters();

    await user.click(filters.active);
    expect(filters.active).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Позвонить в сервис')).toBeInTheDocument();
    expect(screen.queryByText('Оплатить интернет')).not.toBeInTheDocument();

    await user.click(filters.completed);
    expect(screen.getByText('Оплатить интернет')).toBeInTheDocument();
    expect(screen.queryByText('Позвонить в сервис')).not.toBeInTheDocument();

    await user.click(filters.all);
    expect(filters.all).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Позвонить в сервис')).toBeInTheDocument();
    expect(screen.getByText('Оплатить интернет')).toBeInTheDocument();
  });

  it('показывает пустое состояние вкладки «Готово», когда ничего не выполнено', async () => {
    const user = userEvent.setup();
    mockedApi.list.mockResolvedValue([callService]);

    renderApp();
    await screen.findByText('Позвонить в сервис');

    await user.click(getFilters().completed);

    expect(
      screen.getByRole('heading', { name: 'Пока ничего не выполнено' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Показать все задачи' }));
    expect(screen.getByText('Позвонить в сервис')).toBeInTheDocument();
  });

  it('оптимистично отмечает задачу выполненной и синхронизирует ответ сервера', async () => {
    const user = userEvent.setup();
    mockedApi.list.mockResolvedValue([callService, buyBread]);
    let resolveToggle!: (task: Task) => void;
    mockedApi.setCompleted.mockImplementation(
      () =>
        new Promise<Task>((resolve) => {
          resolveToggle = resolve;
        }),
    );

    renderApp();
    await screen.findByText('Позвонить в сервис');

    const checkbox = getTaskCheckbox('Позвонить в сервис');
    await user.click(checkbox);

    expect(mockedApi.setCompleted).toHaveBeenCalledWith('task-1', true);
    expect(checkbox).toBeChecked();
    expect(checkbox).toBeDisabled();
    expect(screen.getByText('Выполнено 1 из 2')).toBeInTheDocument();

    await act(async () => {
      resolveToggle({
        ...callService,
        completed: true,
        updatedAt: '2026-12-14T12:00:00.000Z',
      });
    });

    await waitFor(() => expect(checkbox).toBeEnabled());
    expect(checkbox).toBeChecked();
    expect(screen.getByText('Выполнено 1 из 2')).toBeInTheDocument();
    expect(
      screen.getByRole('progressbar', { name: 'Прогресс выполнения задач' }),
    ).toHaveAttribute('aria-valuenow', '50');
  });

  it('показывает «Всё готово», когда выполнены все задачи', async () => {
    const user = userEvent.setup();
    mockedApi.list.mockResolvedValue([callService, payInternet]);
    mockedApi.setCompleted.mockResolvedValue({
      ...callService,
      completed: true,
    });

    renderApp();
    await screen.findByText('Позвонить в сервис');

    await user.click(getTaskCheckbox('Позвонить в сервис'));

    expect(await screen.findByText('Всё готово — 2 из 2')).toBeInTheDocument();
    expect(
      screen.getByRole('progressbar', { name: 'Прогресс выполнения задач' }),
    ).toHaveAttribute('aria-valuenow', '100');
  });

  it('откатывает отметку и показывает уведомление, если сервер вернул ошибку', async () => {
    const user = userEvent.setup();
    mockedApi.list.mockResolvedValue([callService, buyBread]);
    let rejectToggle!: (reason?: unknown) => void;
    mockedApi.setCompleted.mockImplementation(
      () =>
        new Promise<Task>((_resolve, reject) => {
          rejectToggle = reject;
        }),
    );

    renderApp();
    await screen.findByText('Позвонить в сервис');

    const checkbox = getTaskCheckbox('Позвонить в сервис');
    await user.click(checkbox);
    expect(checkbox).toBeChecked();

    await act(async () => {
      rejectToggle(serverError);
    });

    await waitFor(() => expect(checkbox).not.toBeChecked());
    expect(checkbox).toBeEnabled();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Не удалось связаться с сервером',
    );
    expect(screen.getByText('Выполнено 0 из 2')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Закрыть уведомление' }),
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('удаляет задачу оптимистично и обновляет счётчики', async () => {
    const user = userEvent.setup();
    mockedApi.list.mockResolvedValue([callService, buyBread]);
    mockedApi.remove.mockResolvedValue(undefined);

    renderApp();
    await screen.findByText('Позвонить в сервис');

    await user.click(
      screen.getByRole('button', {
        name: 'Удалить задачу «Позвонить в сервис»',
      }),
    );

    expect(mockedApi.remove).toHaveBeenCalledWith('task-1');
    expect(screen.queryByText('Позвонить в сервис')).not.toBeInTheDocument();
    expect(screen.getByText('Купить хлеб')).toBeInTheDocument();
    expect(getFilters().all).toHaveTextContent('Все1');
  });

  it('возвращает удалённую задачу на место и показывает уведомление при ошибке', async () => {
    const user = userEvent.setup();
    mockedApi.list.mockResolvedValue([callService, buyBread]);
    let rejectRemove!: (reason?: unknown) => void;
    mockedApi.remove.mockImplementation(
      () =>
        new Promise<void>((_resolve, reject) => {
          rejectRemove = reject;
        }),
    );

    renderApp();
    await screen.findByText('Позвонить в сервис');

    await user.click(
      screen.getByRole('button', {
        name: 'Удалить задачу «Позвонить в сервис»',
      }),
    );
    expect(screen.queryByText('Позвонить в сервис')).not.toBeInTheDocument();

    await act(async () => {
      rejectRemove(
        new ApiError('Сервер не смог обработать запрос. Попробуйте ещё раз чуть позже.'),
      );
    });

    expect(await screen.findByText('Позвонить в сервис')).toBeInTheDocument();
    const items = within(screen.getByRole('list', { name: 'Задачи' })).getAllByRole(
      'listitem',
    );
    expect(items[0]).toHaveTextContent('Позвонить в сервис');
    expect(items[1]).toHaveTextContent('Купить хлеб');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Сервер не смог обработать запрос',
    );
    expect(getTaskCheckbox('Позвонить в сервис')).toBeEnabled();
  });

  it('показывает ошибку загрузки и восстанавливается по кнопке «Попробовать снова»', async () => {
    const user = userEvent.setup();
    mockedApi.list
      .mockRejectedValueOnce(serverError)
      .mockResolvedValueOnce([callService]);

    renderApp();

    expect(
      await screen.findByText('Не удалось загрузить задачи'),
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Не удалось связаться с сервером',
    );
    expect(screen.getByPlaceholderText('Что нужно сделать?')).toBeDisabled();
    expect(getFilters().all).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Попробовать снова' }));

    expect(await screen.findByText('Позвонить в сервис')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Что нужно сделать?')).toBeEnabled();
    expect(getFilters().all).toBeEnabled();
  });
});
