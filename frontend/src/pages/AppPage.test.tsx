import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authApi, type AuthUser } from '../api/auth';
import { ApiError, tasksApi, type Task } from '../api/tasks';
import AppPage from './AppPage';

vi.mock('../api/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/auth')>();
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

const mockedAuth = vi.mocked(authApi);
const mockedTasks = vi.mocked(tasksApi);

const alex: AuthUser = { id: 'user-1', login: 'alex' };

const sessionTask: Task = {
  id: 'task-session',
  title: 'Задача из сессии',
  completed: false,
  createdAt: '2026-12-14T11:22:33.456Z',
  updatedAt: '2026-12-14T11:22:33.456Z',
};

function unauthorizedError() {
  return new ApiError('Требуется вход', { status: 401 });
}

function getRegisterForm() {
  return screen.getByRole('form', { name: 'Регистрация' });
}

function getLoginForm() {
  return screen.getByRole('form', { name: 'Вход' });
}

async function renderAnonymous() {
  render(<AppPage />);
  await screen.findByRole('button', { name: 'Зарегистрироваться' });
}

async function fillRegistration(
  user: ReturnType<typeof userEvent.setup>,
  values: { login: string; password: string; passwordConfirm: string },
) {
  const form = getRegisterForm();
  const login = within(form).getByLabelText('Логин');
  const password = within(form).getByLabelText('Пароль', { exact: true });
  const confirm = within(form).getByLabelText('Повтор пароля');

  await user.clear(login);
  await user.type(login, values.login);
  await user.clear(password);
  await user.type(password, values.password);
  await user.clear(confirm);
  await user.type(confirm, values.passwordConfirm);
}

describe('AppPage auth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedAuth.me.mockRejectedValue(unauthorizedError());
    mockedAuth.logout.mockResolvedValue(undefined);
    mockedTasks.list.mockResolvedValue([]);
  });

  it('показывает регистрацию и переключает видимость пароля и повтора пароля', async () => {
    const user = userEvent.setup();
    await renderAnonymous();

    const form = getRegisterForm();
    const password = within(form).getByLabelText('Пароль', { exact: true });
    const confirm = within(form).getByLabelText('Повтор пароля');

    expect(password).toHaveAttribute('type', 'password');
    expect(confirm).toHaveAttribute('type', 'password');
    expect(
      within(form).getByLabelText('Логин'),
    ).toHaveAttribute('autocomplete', 'username');

    const showPassword = within(form).getByRole('button', {
      name: 'Показать пароль',
    });
    expect(showPassword).toHaveAttribute('aria-pressed', 'false');

    await user.click(showPassword);
    expect(password).toHaveAttribute('type', 'text');
    expect(confirm).toHaveAttribute('type', 'password');
    const hidePassword = within(form).getByRole('button', {
      name: 'Скрыть пароль',
    });
    expect(hidePassword).toHaveAttribute('aria-pressed', 'true');

    const showConfirm = within(form).getByRole('button', {
      name: 'Показать повтор пароля',
    });
    await user.click(showConfirm);
    expect(confirm).toHaveAttribute('type', 'text');
    expect(password).toHaveAttribute('type', 'text');
    const hideConfirm = within(form).getByRole('button', {
      name: 'Скрыть повтор пароля',
    });
    expect(hideConfirm).toHaveAttribute('aria-pressed', 'true');

    await user.click(hidePassword);
    expect(password).toHaveAttribute('type', 'password');
    expect(confirm).toHaveAttribute('type', 'text');

    await user.click(hideConfirm);
    expect(confirm).toHaveAttribute('type', 'password');
  });

  it('валидирует логин, пароль и повтор пароля до отправки на сервер', async () => {
    const user = userEvent.setup();
    await renderAnonymous();

    await user.click(
      screen.getByRole('button', { name: 'Зарегистрироваться' }),
    );

    expect(await screen.findByText('Придумайте логин')).toBeInTheDocument();
    expect(screen.getByText('Придумайте пароль')).toBeInTheDocument();
    expect(screen.getByText('Повторите пароль')).toBeInTheDocument();
    expect(mockedAuth.register).not.toHaveBeenCalled();

    await fillRegistration(user, {
      login: 'ab',
      password: '12345',
      passwordConfirm: '123456',
    });
    await user.click(
      screen.getByRole('button', { name: 'Зарегистрироваться' }),
    );

    const form = getRegisterForm();
    expect(
      within(form).getByText('Логин — от 3 до 32 символов'),
    ).toBeInTheDocument();
    expect(
      within(form).getByText('Пароль — минимум 6 символов'),
    ).toBeInTheDocument();
    expect(within(form).getByText('Пароли не совпадают')).toBeInTheDocument();
    expect(mockedAuth.register).not.toHaveBeenCalled();

    await fillRegistration(user, {
      login: 'bad login',
      password: 'secret123',
      passwordConfirm: 'secret123',
    });
    await user.click(
      screen.getByRole('button', { name: 'Зарегистрироваться' }),
    );
    expect(
      within(form).getByText(
        'Логин может содержать буквы, цифры, точку, дефис и подчёркивание',
      ),
    ).toBeInTheDocument();
    expect(mockedAuth.register).not.toHaveBeenCalled();
  });

  it('регистрирует пользователя, открывает личный список и выходит из аккаунта', async () => {
    const user = userEvent.setup();
    mockedAuth.register.mockResolvedValue(alex);

    await renderAnonymous();

    await fillRegistration(user, {
      login: '  alex  ',
      password: 'secret123',
      passwordConfirm: 'secret123',
    });
    await user.click(
      screen.getByRole('button', { name: 'Зарегистрироваться' }),
    );

    await waitFor(() =>
      expect(mockedAuth.register).toHaveBeenCalledWith({
        login: 'alex',
        password: 'secret123',
        passwordConfirm: 'secret123',
      }),
    );
    expect(await screen.findByText('Список пуст')).toBeInTheDocument();
    expect(screen.getByText('alex')).toBeInTheDocument();
    expect(document.title).toBe('Мой список — Список задач');
    expect(mockedTasks.list).toHaveBeenCalledTimes(1);

    await user.click(
      screen.getByRole('button', { name: 'Выйти из аккаунта' }),
    );

    await waitFor(() => expect(mockedAuth.logout).toHaveBeenCalledTimes(1));
    expect(
      await screen.findByRole('heading', { name: 'С возвращением' }),
    ).toBeInTheDocument();
    const tabs = screen.getByRole('group', { name: 'Вход или регистрация' });
    expect(within(tabs).getByRole('button', { name: 'Вход' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('показывает ошибку занятого логина под полем и не открывает приложение', async () => {
    const user = userEvent.setup();
    mockedAuth.register.mockRejectedValue(
      new ApiError('Этот логин уже занят', { status: 409 }),
    );

    await renderAnonymous();
    await fillRegistration(user, {
      login: 'alex',
      password: 'secret123',
      passwordConfirm: 'secret123',
    });
    await user.click(
      screen.getByRole('button', { name: 'Зарегистрироваться' }),
    );

    const form = getRegisterForm();
    expect(
      await within(form).findByText('Этот логин уже занят'),
    ).toBeInTheDocument();
    expect(within(form).getByLabelText('Логин')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(screen.queryByText('Список пуст')).not.toBeInTheDocument();
    expect(mockedTasks.list).not.toHaveBeenCalled();
  });

  it('выполняет вход существующего пользователя и показывает ошибку неверного пароля', async () => {
    const user = userEvent.setup();
    await renderAnonymous();

    const tabs = screen.getByRole('group', { name: 'Вход или регистрация' });
    await user.click(within(tabs).getByRole('button', { name: 'Вход' }));

    expect(
      screen.getByRole('heading', { name: 'С возвращением' }),
    ).toBeInTheDocument();

    let form = getLoginForm();
    await user.click(within(form).getByRole('button', { name: 'Войти' }));
    expect(within(form).getByText('Введите логин')).toBeInTheDocument();
    expect(within(form).getByText('Введите пароль')).toBeInTheDocument();
    expect(mockedAuth.login).not.toHaveBeenCalled();

    await user.type(within(form).getByLabelText('Логин'), '  alex ');
    await user.type(
      within(form).getByLabelText('Пароль', { exact: true }),
      'wrong-pass',
    );
    mockedAuth.login.mockRejectedValueOnce(
      new ApiError('Неверный логин или пароль', { status: 401 }),
    );
    await user.click(within(form).getByRole('button', { name: 'Войти' }));

    expect(mockedAuth.login).toHaveBeenCalledWith({
      login: 'alex',
      password: 'wrong-pass',
    });
    expect(
      await within(form).findByText('Неверный логин или пароль'),
    ).toBeInTheDocument();

    form = getLoginForm();
    const passwordInput = within(form).getByLabelText('Пароль', {
      exact: true,
    });
    await user.click(
      within(form).getByRole('button', { name: 'Показать пароль' }),
    );
    expect(passwordInput).toHaveAttribute('type', 'text');
    await user.clear(passwordInput);
    await user.type(passwordInput, 'secret123');

    mockedAuth.login.mockResolvedValueOnce(alex);
    await user.click(within(form).getByRole('button', { name: 'Войти' }));

    expect(mockedAuth.login).toHaveBeenLastCalledWith({
      login: 'alex',
      password: 'secret123',
    });
    expect(await screen.findByText('Список пуст')).toBeInTheDocument();
    expect(screen.getByText('alex')).toBeInTheDocument();
  });

  it('восстанавливает сессию при загрузке и сразу показывает список задач', async () => {
    mockedAuth.me.mockResolvedValue(alex);
    mockedTasks.list.mockResolvedValue([sessionTask]);

    render(<AppPage />);

    expect(await screen.findByText('Задача из сессии')).toBeInTheDocument();
    expect(screen.getByText('alex')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Зарегистрироваться' }),
    ).not.toBeInTheDocument();
    expect(mockedAuth.me).toHaveBeenCalledTimes(1);
  });

  it('показывает ошибку проверки входа и повторяет запрос по кнопке', async () => {
    const user = userEvent.setup();
    mockedAuth.me.mockRejectedValueOnce(
      new ApiError(
        'Не удалось связаться с сервером. Проверьте подключение и попробуйте ещё раз.',
      ),
    );

    render(<AppPage />);

    expect(
      await screen.findByRole('heading', {
        name: 'Не удалось проверить вход',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Не удалось связаться с сервером/),
    ).toBeInTheDocument();

    mockedAuth.me.mockResolvedValueOnce(alex);
    await user.click(
      screen.getByRole('button', { name: 'Попробовать снова' }),
    );

    expect(await screen.findByText('Список пуст')).toBeInTheDocument();
    expect(mockedAuth.me).toHaveBeenCalledTimes(2);
  });

  it('возвращает на форму входа, если сессия истекла при загрузке задач', async () => {
    mockedAuth.me.mockResolvedValue(alex);
    mockedTasks.list.mockRejectedValue(unauthorizedError());

    render(<AppPage />);

    expect(
      await screen.findByRole('heading', { name: 'С возвращением' }),
    ).toBeInTheDocument();
    const tabs = screen.getByRole('group', { name: 'Вход или регистрация' });
    expect(within(tabs).getByRole('button', { name: 'Вход' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(mockedTasks.list).toHaveBeenCalledTimes(1);
  });
});
