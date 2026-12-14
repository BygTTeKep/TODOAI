import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';

interface TaskResponse {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

interface UserResponse {
  id: string;
  login: string;
}

type Agent = ReturnType<typeof request.agent>;

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DEFAULT_PASSWORD = 'secret123';

async function createApp(): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();
  return app;
}

async function registerUser(
  agent: Agent,
  login = 'alex',
  password = DEFAULT_PASSWORD,
): Promise<UserResponse> {
  const response = await agent
    .post('/api/auth/register')
    .send({ login, password, passwordConfirm: password })
    .expect(201);
  return (response.body as { user: UserResponse }).user;
}

describe('Auth API', () => {
  let app: INestApplication<App>;
  const originalDatabasePath = process.env.DATABASE_PATH;
  const originalCookieSecure = process.env.COOKIE_SECURE;

  beforeEach(async () => {
    process.env.DATABASE_PATH = ':memory:';
    app = await createApp();
  });

  afterEach(async () => {
    await app.close();
    if (originalDatabasePath === undefined) {
      delete process.env.DATABASE_PATH;
    } else {
      process.env.DATABASE_PATH = originalDatabasePath;
    }
    if (originalCookieSecure === undefined) {
      delete process.env.COOKIE_SECURE;
    } else {
      process.env.COOKIE_SECURE = originalCookieSecure;
    }
  });

  const server = () => app.getHttpServer();

  it('регистрирует пользователя, выдаёт HttpOnly cookie и сразу авторизует', async () => {
    const agent = request.agent(server());

    const response = await agent
      .post('/api/auth/register')
      .send({
        login: '  Alice  ',
        password: DEFAULT_PASSWORD,
        passwordConfirm: DEFAULT_PASSWORD,
      })
      .expect(201);

    const user = (response.body as { user: UserResponse }).user;
    expect(user).toMatchObject({ login: 'Alice' });
    expect(user.id).toMatch(UUID_V4);

    const setCookie = response.headers['set-cookie'];
    const cookieHeader = Array.isArray(setCookie)
      ? setCookie.join('; ')
      : String(setCookie ?? '');
    expect(cookieHeader).toContain('todoai_session=');
    expect(cookieHeader).toContain('HttpOnly');
    expect(cookieHeader).toContain('SameSite=Lax');
    expect(cookieHeader).toContain('Path=/');
    expect(cookieHeader).toContain('Max-Age=2592000');
    expect(cookieHeader).not.toContain('Secure');

    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body).toEqual({ user });
  });

  it('ставит Secure-флаг cookie при COOKIE_SECURE=true', async () => {
    process.env.COOKIE_SECURE = 'true';
    const agent = request.agent(server());

    const response = await agent
      .post('/api/auth/register')
      .send({
        login: 'secure_user',
        password: DEFAULT_PASSWORD,
        passwordConfirm: DEFAULT_PASSWORD,
      })
      .expect(201);

    const cookieHeader = String(response.headers['set-cookie'] ?? '');
    expect(cookieHeader).toContain('Secure');
  });

  it('не позволяет зарегистрировать занятый логин, включая другой регистр', async () => {
    const agent = request.agent(server());
    await registerUser(agent, 'alex');

    const duplicate = await agent
      .post('/api/auth/register')
      .send({
        login: 'ALEX',
        password: 'another-pass',
        passwordConfirm: 'another-pass',
      })
      .expect(409);
    expect((duplicate.body as { message: string }).message).toBe(
      'Этот логин уже занят',
    );

    const secondAgent = request.agent(server());
    await secondAgent
      .post('/api/auth/register')
      .send({
        login: 'alex',
        password: 'another-pass',
        passwordConfirm: 'another-pass',
      })
      .expect(409);
  });

  it('выполняет вход по логину и паролю без учёта регистра логина', async () => {
    const owner = request.agent(server());
    const registered = await registerUser(owner, 'Alice');

    const guest = request.agent(server());
    const loginResponse = await guest
      .post('/api/auth/login')
      .send({ login: '  alice ', password: DEFAULT_PASSWORD })
      .expect(200);

    expect(loginResponse.body).toEqual({ user: registered });
    expect(loginResponse.headers['set-cookie']).toBeDefined();
    const me = await guest.get('/api/auth/me').expect(200);
    expect(me.body).toEqual({ user: registered });
  });

  it('отклоняет неверный пароль и несуществующий логин одинаковым сообщением', async () => {
    const agent = request.agent(server());
    await registerUser(agent, 'alex');

    const wrongPassword = await request(server())
      .post('/api/auth/login')
      .send({ login: 'alex', password: 'wrong-password' })
      .expect(401);
    expect((wrongPassword.body as { message: string }).message).toBe(
      'Неверный логин или пароль',
    );

    const unknownLogin = await request(server())
      .post('/api/auth/login')
      .send({ login: 'nobody', password: DEFAULT_PASSWORD })
      .expect(401);
    expect((unknownLogin.body as { message: string }).message).toBe(
      'Неверный логин или пароль',
    );
    expect(unknownLogin.headers['set-cookie']).toBeUndefined();
  });

  it('выходит из аккаунта: сессия удаляется, старая cookie больше не работает', async () => {
    const agent = request.agent(server());
    const registerResponse = await agent
      .post('/api/auth/register')
      .send({
        login: 'alex',
        password: DEFAULT_PASSWORD,
        passwordConfirm: DEFAULT_PASSWORD,
      })
      .expect(201);
    const cookiePair = String(registerResponse.headers['set-cookie']).split(';')[0];

    await agent.get('/api/tasks').expect(200);
    const logoutResponse = await agent.post('/api/auth/logout').expect(204);
    expect(String(logoutResponse.headers['set-cookie'])).toContain(
      'todoai_session=;',
    );

    await agent.get('/api/auth/me').expect(401);
    await agent.get('/api/tasks').expect(401);
    await request(server())
      .get('/api/tasks')
      .set('Cookie', cookiePair as string)
      .expect(401);
  });

  it('возвращает 401 на /auth/me и защищённые маршруты без cookie', async () => {
    const me = await request(server()).get('/api/auth/me').expect(401);
    expect((me.body as { message: string }).message).toBe('Требуется вход');

    await request(server()).get('/api/tasks').expect(401);
    await request(server())
      .post('/api/tasks')
      .send({ title: 'Без входа' })
      .expect(401);
  });

  it('выход без активной сессии идемпотентен', async () => {
    await request(server()).post('/api/auth/logout').expect(204);
  });

  describe('валидация регистрации и входа', () => {
    it.each([
      ['пустой логин', { login: '', password: 'secret123', passwordConfirm: 'secret123' }, 'Логин — от 3 до 32 символов'],
      ['короткий логин', { login: 'ab', password: 'secret123', passwordConfirm: 'secret123' }, 'Логин — от 3 до 32 символов'],
      ['недопустимые символы в логине', { login: 'bad login!', password: 'secret123', passwordConfirm: 'secret123' }, 'Логин может содержать буквы, цифры, точку, дефис и подчёркивание'],
      ['короткий пароль', { login: 'alex', password: '12345', passwordConfirm: '12345' }, 'Пароль — минимум 6 символов'],
      ['пустой повтор пароля', { login: 'alex', password: 'secret123', passwordConfirm: '' }, 'Повторите пароль'],
      ['пароли не совпадают', { login: 'alex', password: 'secret123', passwordConfirm: 'secret124' }, 'Пароли не совпадают'],
    ])('отклоняет: %s', async (_name, body, expectedMessage) => {
      const response = await request(server())
        .post('/api/auth/register')
        .send(body)
        .expect(400);

      expect(response.headers['set-cookie']).toBeUndefined();
      expect((response.body as { message: string[] }).message).toContain(
        expectedMessage,
      );

      const loginAttempt = await request(server())
        .post('/api/auth/login')
        .send({ login: 'alex', password: 'secret123' })
        .expect(401);
      expect(loginAttempt.status).toBe(401);
    });

    it('отклоняет отсутствующие поля и лишние ключи', async () => {
      const missing = await request(server())
        .post('/api/auth/register')
        .send({})
        .expect(400);
      expect((missing.body as { message: string[] }).message).toEqual(
        expect.arrayContaining([
          'Логин должен быть строкой',
          'Пароль должен быть строкой',
          'Повторите пароль',
        ]),
      );

      const extra = await request(server())
        .post('/api/auth/register')
        .send({
          login: 'alex',
          password: 'secret123',
          passwordConfirm: 'secret123',
          role: 'admin',
        })
        .expect(400);
      expect((extra.body as { message: string[] }).message[0]).toContain(
        'Лишние поля: role',
      );
    });

    it('требует логин и пароль для входа', async () => {
      const empty = await request(server())
        .post('/api/auth/login')
        .send({ login: '', password: '' })
        .expect(400);
      expect((empty.body as { message: string[] }).message).toEqual(
        expect.arrayContaining(['Введите логин', 'Введите пароль']),
      );

      const extra = await request(server())
        .post('/api/auth/login')
        .send({ login: 'alex', password: 'secret123', remember: true })
        .expect(400);
      expect((extra.body as { message: string[] }).message[0]).toContain(
        'Лишние поля: remember',
      );
    });
  });
});

describe('Tasks API', () => {
  let app: INestApplication<App>;
  let agent: Agent;
  const originalDatabasePath = process.env.DATABASE_PATH;

  beforeEach(async () => {
    process.env.DATABASE_PATH = ':memory:';
    app = await createApp();
    agent = request.agent(app.getHttpServer());
    await registerUser(agent);
  });

  afterEach(async () => {
    await app.close();
    if (originalDatabasePath === undefined) {
      delete process.env.DATABASE_PATH;
    } else {
      process.env.DATABASE_PATH = originalDatabasePath;
    }
  });

  const server = () => app.getHttpServer();

  async function createTask(title: string): Promise<TaskResponse> {
    const response = await agent
      .post('/api/tasks')
      .send({ title })
      .expect(201);
    return response.body as TaskResponse;
  }

  it('GET /api/health возвращает статус ok', async () => {
    const response = await request(server()).get('/api/health').expect(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('изначально возвращает пустой список задач', async () => {
    const response = await agent.get('/api/tasks').expect(200);
    expect(response.body).toEqual([]);
  });

  it('создаёт задачу, обрезает пробелы и возвращает полную модель', async () => {
    const response = await agent
      .post('/api/tasks')
      .send({ title: '  Позвонить в сервис  ' })
      .expect(201);

    const task = response.body as TaskResponse;
    expect(task).toMatchObject({
      title: 'Позвонить в сервис',
      completed: false,
    });
    expect(task.id).toMatch(UUID_V4);
    expect(new Date(task.createdAt).toISOString()).toBe(task.createdAt);
    expect(task.updatedAt).toBe(task.createdAt);
  });

  it('возвращает задачи в порядке «новые сверху»', async () => {
    await createTask('Первая');
    await createTask('Вторая');
    await createTask('Третья');

    const response = await agent.get('/api/tasks').expect(200);
    const titles = (response.body as TaskResponse[]).map((task) => task.title);

    expect(titles).toEqual(['Третья', 'Вторая', 'Первая']);
  });

  it('отмечает задачу выполненной и возвращает её обратно в работу', async () => {
    const created = await createTask('Сделать отчёт');

    const completedResponse = await agent
      .patch(`/api/tasks/${created.id}`)
      .send({ completed: true })
      .expect(200);
    const completed = completedResponse.body as TaskResponse;

    expect(completed.completed).toBe(true);
    expect(completed.title).toBe('Сделать отчёт');
    expect(completed.createdAt).toBe(created.createdAt);
    expect(Date.parse(completed.updatedAt)).toBeGreaterThanOrEqual(
      Date.parse(created.updatedAt),
    );

    const activeResponse = await agent
      .patch(`/api/tasks/${created.id}`)
      .send({ completed: false })
      .expect(200);

    expect((activeResponse.body as TaskResponse).completed).toBe(false);
  });

  it('удаляет задачу и не возвращает её в списке', async () => {
    const first = await createTask('Удалить меня');
    const second = await createTask('Оставить меня');

    await agent.delete(`/api/tasks/${first.id}`).expect(204);

    const response = await agent.get('/api/tasks').expect(200);
    const tasks = response.body as TaskResponse[];
    expect(tasks).toHaveLength(1);
    expect(tasks[0]?.id).toBe(second.id);

    await agent.delete(`/api/tasks/${first.id}`).expect(404);
  });

  it('возвращает 404 при обновлении или удалении несуществующей задачи', async () => {
    const missingId = '11111111-1111-4111-8111-111111111111';

    const patchResponse = await agent
      .patch(`/api/tasks/${missingId}`)
      .send({ completed: true })
      .expect(404);
    expect((patchResponse.body as { message: string }).message).toBe(
      'Задача не найдена',
    );

    const deleteResponse = await agent
      .delete(`/api/tasks/${missingId}`)
      .expect(404);
    expect((deleteResponse.body as { message: string }).message).toBe(
      'Задача не найдена',
    );
  });

  it('не показывает и не меняет задачи другого пользователя', async () => {
    const aliceTask = await createTask('Задача Алисы');

    const bobAgent = request.agent(server());
    await registerUser(bobAgent, 'bob', 'bob-password');

    const bobList = await bobAgent.get('/api/tasks').expect(200);
    expect(bobList.body).toEqual([]);

    await bobAgent
      .patch(`/api/tasks/${aliceTask.id}`)
      .send({ completed: true })
      .expect(404);
    await bobAgent.delete(`/api/tasks/${aliceTask.id}`).expect(404);
    await bobAgent
      .post('/api/tasks')
      .send({ title: 'Задача Боба' })
      .expect(201);

    const aliceList = await agent.get('/api/tasks').expect(200);
    const aliceTitles = (aliceList.body as TaskResponse[]).map(
      (task) => task.title,
    );
    expect(aliceTitles).toEqual(['Задача Алисы']);

    const bobListAfter = await bobAgent.get('/api/tasks').expect(200);
    const bobTitles = (bobListAfter.body as TaskResponse[]).map(
      (task) => task.title,
    );
    expect(bobTitles).toEqual(['Задача Боба']);
  });

  describe('валидация', () => {
    it.each([
      ['пустая строка', { title: '' }, 'Название задачи не может быть пустым'],
      ['только пробелы', { title: '    ' }, 'Название задачи не может быть пустым'],
      ['не строка', { title: 42 }, 'Название задачи должно быть строкой'],
      [
        'длиннее 200 символов',
        { title: 'а'.repeat(201) },
        'Название задачи должно быть не длиннее 200 символов',
      ],
    ])('POST отклоняет %s', async (_caseName, body, expectedMessage) => {
      const response = await agent
        .post('/api/tasks')
        .send(body)
        .expect(400);

      expect(response.body).toMatchObject({
        statusCode: 400,
        error: 'Bad Request',
      });
      expect((response.body as { message: string[] }).message).toContain(
        expectedMessage,
      );

      const list = await agent.get('/api/tasks').expect(200);
      expect(list.body).toEqual([]);
    });

    it('POST принимает заголовок ровно из 200 символов и обрезает пробелы', async () => {
      const title = 'а'.repeat(200);
      const task = await createTask(`  ${title}  `);
      expect(task.title).toBe(title);
    });

    it('POST отклоняет отсутствующий title и лишние поля', async () => {
      const missing = await agent.post('/api/tasks').send({}).expect(400);
      expect((missing.body as { message: string[] }).message[0]).toBe(
        'Название задачи должно быть строкой',
      );

      const extra = await agent
        .post('/api/tasks')
        .send({ title: 'Задача', completed: true })
        .expect(400);
      expect((extra.body as { message: string[] }).message[0]).toContain(
        'Лишние поля: completed',
      );
    });

    it('POST отклоняет тело, не являющееся JSON-объектом', async () => {
      const response = await agent
        .post('/api/tasks')
        .set('Content-Type', 'application/json')
        .send('[]')
        .expect(400);
      expect((response.body as { message: string[] }).message).toContain(
        'Тело запроса должно быть JSON-объектом',
      );
    });

    it.each([
      ['без completed', {}],
      ['completed не boolean', { completed: 'yes' }],
      ['completed = null', { completed: null }],
      ['лишнее поле', { completed: true, title: 'Нельзя' }],
    ])('PATCH отклоняет тело: %s', async (_caseName, body) => {
      const task = await createTask('Задача');

      const response = await agent
        .patch(`/api/tasks/${task.id}`)
        .send(body)
        .expect(400);

      expect((response.body as { message: string[] }).message.length).toBeGreaterThan(0);

      const list = await agent.get('/api/tasks').expect(200);
      expect((list.body as TaskResponse[])[0]?.completed).toBe(false);
    });

    it('отклоняет некорректный id в PATCH и DELETE', async () => {
      await agent
        .patch('/api/tasks/not-a-uuid')
        .send({ completed: true })
        .expect(400);
      await agent.delete('/api/tasks/not-a-uuid').expect(400);
    });
  });
});

describe('Сохранение данных между запусками', () => {
  let tempDir: string;
  let previousPath: string | undefined;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'todoai-e2e-'));
    previousPath = process.env.DATABASE_PATH;
  });

  afterEach(() => {
    rmSync(tempDir, { recursive: true, force: true });
    if (previousPath === undefined) {
      delete process.env.DATABASE_PATH;
    } else {
      process.env.DATABASE_PATH = previousPath;
    }
  });

  it('пользователи, сессии и задачи переживают перезапуск приложения', async () => {
    process.env.DATABASE_PATH = join(tempDir, 'tasks.sqlite');

    let app = await createApp();
    let createdId = '';
    let cookiePair = '';

    try {
      const agent = request.agent(app.getHttpServer());
      const registerResponse = await agent
        .post('/api/auth/register')
        .send({
          login: 'alex',
          password: DEFAULT_PASSWORD,
          passwordConfirm: DEFAULT_PASSWORD,
        })
        .expect(201);
      cookiePair = String(registerResponse.headers['set-cookie']).split(';')[0] as string;

      const created = await agent
        .post('/api/tasks')
        .send({ title: 'Пережить перезапуск' })
        .expect(201);
      createdId = (created.body as TaskResponse).id;

      await agent
        .patch(`/api/tasks/${createdId}`)
        .send({ completed: true })
        .expect(200);
    } finally {
      await app.close();
    }

    app = await createApp();
    try {
      const meWithOldCookie = await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Cookie', cookiePair)
        .expect(200);
      expect((meWithOldCookie.body as { user: UserResponse }).user.login).toBe(
        'alex',
      );

      const newAgent = request.agent(app.getHttpServer());
      await newAgent
        .post('/api/auth/login')
        .send({ login: 'alex', password: DEFAULT_PASSWORD })
        .expect(200);

      const response = await newAgent.get('/api/tasks').expect(200);
      const tasks = response.body as TaskResponse[];

      expect(tasks).toHaveLength(1);
      expect(tasks[0]).toMatchObject({
        id: createdId,
        title: 'Пережить перезапуск',
        completed: true,
      });
    } finally {
      await app.close();
    }
  });

  it('мигрирует старую БД без user_id и передаёт старые задачи первому пользователю', async () => {
    const databasePath = join(tempDir, 'legacy.sqlite');
    const legacyDb = new DatabaseSync(databasePath);
    legacyDb.exec(`
      CREATE TABLE tasks (
        id         TEXT PRIMARY KEY,
        title      TEXT NOT NULL,
        completed  INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
    const now = '2026-12-01T10:00:00.000Z';
    legacyDb
      .prepare(
        `INSERT INTO tasks (id, title, completed, created_at, updated_at)
         VALUES (?, ?, 0, ?, ?)`,
      )
      .run('legacy-task-1', 'Старая задача', now, now);
    legacyDb.close();

    process.env.DATABASE_PATH = databasePath;
    const app = await createApp();

    try {
      const firstAgent = request.agent(app.getHttpServer());
      await registerUser(firstAgent, 'first-user');

      const firstList = await firstAgent.get('/api/tasks').expect(200);
      const firstTasks = firstList.body as TaskResponse[];
      expect(firstTasks).toHaveLength(1);
      expect(firstTasks[0]).toMatchObject({
        id: 'legacy-task-1',
        title: 'Старая задача',
        completed: false,
      });

      const secondAgent = request.agent(app.getHttpServer());
      await registerUser(secondAgent, 'second-user');
      const secondList = await secondAgent.get('/api/tasks').expect(200);
      expect(secondList.body).toEqual([]);
    } finally {
      await app.close();
    }
  });
});
