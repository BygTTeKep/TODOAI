# CLAUDE.md — проект «Список задач»

Этот файл — краткая инструкция для агентов и разработчиков, которые продолжат работу над проектом. Подробные решения, контракт API и стратегия лендинга лежат в [`docs/`](./docs/README.md).

## Что это

Веб-сайт «Список задач»: на `/` — конверсионный лендинг (стратегия, тексты и SEO — в [`docs/landing.md`](./docs/landing.md)), на `/app` — личный список задач с регистрацией и входом. Пользователь регистрируется по логину и паролю (повтор пароля, кнопка-глазок), входит, добавляет задачи, отмечает выполненные и удаляет ненужные. Задачи привязаны к аккаунту и хранятся в SQLite, переживая обновление страницы и перезапуск сервера.

Подтверждения почты, восстановления пароля, смены пароля и rate limiting нет — ограничения зафиксированы в `docs/features.md` и `docs/api.md`.

## Расположение

```
/home/alex/thecreator/TODOAI/
├── compose.yaml      Docker Compose: backend + frontend (nginx) + том todoai-data
├── compose.aidreams.yaml  override для todoai.aidreamsstudio.ru: сеть aidreams (алиас todoai), без порта 8080, COOKIE_SECURE=true
├── .env.example      APP_PORT, CORS_ORIGINS, COOKIE_SECURE для compose
├── backend/          NestJS 12 (ESM, TypeScript) + встроенный node:sqlite
│   ├── Dockerfile    multi-stage: deps → build → runtime (node:24-alpine, non-root)
│   └── .dockerignore
├── frontend/         Vite + React 19 + TypeScript
│   ├── Dockerfile    multi-stage: Vite build → nginx:alpine
│   ├── nginx/default.conf    статика, SPA-fallback, прокси /api/, кэш, gzip, security-заголовки
│   └── .dockerignore
└── home/
    ├── CLAUDE.md     этот файл
    ├── docs/         решения, функции, контракт API, Docker, лендинг, каталог скиллов
    ├── .agents/skills/landing-page/    скилл landing-page (SKILL.md, REFERENCES.md, SOURCE.md, LICENSE)
    └── .claude/skills/landing-page -> ../../.agents/skills/landing-page
```

Каталог `backendm` из исходной формулировки задачи трактуется как опечатка: в корне уже существуют каталоги `backend/` и `frontend/`, работа ведётся в них.

## Скиллы

- В `home/.agents/skills/landing-page/` установлен скилл `landing-page` из [boraoztunc/skills](https://github.com/boraoztunc/skills/tree/main/landing-page) (коммит `d827e5cb36e070fd4c185e60b0b2f65485a3404d`, лицензия MIT, авторство MengTo/Skills). Для Claude Code добавлен относительный симлинк `home/.claude/skills/landing-page`.
- Каталог скиллов, назначение и порядок обновления — в [`docs/skills.md`](./docs/skills.md). Происхождение, контрольные суммы и команда обновления — в `SOURCE.md` внутри каталога скилла.
- `SKILL.md` и `REFERENCES.md` не редактировать вручную: изменения вносятся обновлением из upstream. Проектные правила и уточнения к применению скилла хранить в `docs/`, а не внутри файлов upstream.

## Команды

### Бэкенд (`backend/`)

```bash
npm install
npm run start:dev     # http://localhost:3000, watch-режим
npm run build         # сборка в dist/
npm run start:prod    # node dist/main.js
npm test              # юнит-тесты (Vitest)
npm run test:e2e      # e2e-тесты HTTP API и auth (Vitest + supertest)
npm run typecheck     # tsc --noEmit
```

### Фронтенд (`frontend/`)

```bash
npm install
npm run dev           # http://localhost:5173, /api проксируется на localhost:3000
npm run build         # tsc -b && vite build → dist/
npm run preview       # локальный просмотр production-сборки
npm test              # тесты (Vitest + Testing Library)
npm run typecheck     # tsc -b --pretty false
```

### Быстрый запуск

В двух терминалах:

```bash
cd backend && npm run start:dev
cd frontend && npm run dev
```

Открыть `http://localhost:5173` (лендинг) или `http://localhost:5173/app` (регистрация/вход и личный список).

### Docker Compose

```bash
cp .env.example .env          # необязательно: APP_PORT=8080, CORS_ORIGINS, COOKIE_SECURE
docker compose up --build -d
docker compose ps             # оба сервиса должны быть healthy
docker compose logs -f backend frontend
docker compose down           # остановить; том todoai-data с пользователями, сессиями и задачами сохраняется
docker compose down -v        # остановить и удалить том с данными
```

Приложение: `http://localhost:8080` (лендинг), `http://localhost:8080/app` (приложение), API — через nginx на `http://localhost:8080/api/health`. Порт меняется переменной `APP_PORT`, флаг `Secure` cookie — `COOKIE_SECURE=true` (только за HTTPS). Подробности — в [`docs/docker.md`](./docs/docker.md).

Для поддомена `todoai.aidreamsstudio.ru` (общий nginx `AiDreamsStudioDevops`):

```bash
docker compose -f compose.yaml -f compose.aidreams.yaml up -d --build
```

Override подключает `frontend` к внешней сети `aidreams` с алиасом `todoai`, снимает публикацию порта 8080 и включает `COOKIE_SECURE=true`. Полный порядок (DNS, сертификат, `TODOAI_DOMAIN` в `.env` devops) — в `/home/alex/thecreator/AiDreamsStudio/AiDreamsStudioDevops/README.md`.

## Архитектура

### Бэкенд

- NestJS 12, ESM (`"type": "module"`), TypeScript 6. **Относительные импорты обязаны заканчиваться на `.js`** — этого требует `moduleResolution: nodenext`.
- Глобальный префикс API — `api`. Маршруты: `/api/auth/*`, `/api/tasks`, `/api/health`.
- Валидация — `StandardSchemaValidationPipe` (встроен в Nest 12) + схемы Zod. DTO-классы и `class-validator` не используются. Кастомный `exceptionFactory` отдаёт сообщения без префикса поля.
- **БД.** `DatabaseModule` (`@Global`) предоставляет единственный `DatabaseService` с `DatabaseSync` (`node:sqlite`); его инжектят `TasksRepository` и `AuthRepository`. Схема и миграции — в `DatabaseService.migrate()`: таблицы `users`, `sessions`, `tasks`; `PRAGMA foreign_keys = ON`, WAL, `busy_timeout`. Для БД до появления аккаунтов в `tasks` добавляется колонка `user_id`; задачи без владельца забирает первый зарегистрированный пользователь. Закрытие соединения — в `onModuleDestroy`.
- **Аккаунты (`src/auth/`).**
  - `password.util.ts`: `scryptSync` + случайная 16-байтовая соль, ключ 64 байта, формат `scrypt$<saltHex>$<keyHex>`, проверка через `timingSafeEqual`. Пароли никогда не логируются и не возвращаются API.
  - `cookies.ts`: `SESSION_COOKIE_NAME = 'todoai_session'`, TTL 30 дней, `readCookie`, `hashSessionToken` (SHA-256; в БД хранится только хеш), `sessionCookieOptions()` — `httpOnly`, `sameSite: 'lax'`, `secure` при `COOKIE_SECURE=true`, `path: '/'`.
  - `auth.schemas.ts`: `registerSchema` (логин 3–32 символа `[\p{L}\p{N}._-]`, пароль 6–72, `passwordConfirm`, `superRefine` на совпадение), `loginSchema`.
  - `auth.service.ts`: регистрация (проверка занятого логина без учёта регистра → 409 «Этот логин уже занят», хеш пароля, пользователь, `claimOrphanTasks`, сессия), вход (401 «Неверный логин или пароль» без раскрытия существования логина), выход (удаление сессии), поиск пользователя по токену сессии, очистка просроченных сессий при создании новой.
  - `auth.guard.ts` + `current-user.decorator.ts`: `AuthGuard` читает cookie, находит пользователя и кладёт в `request.user`; без сессии — 401 «Требуется вход». `@CurrentUser()` отдаёт `AuthUser` в контроллер. `AuthModule` экспортирует `AuthGuard` и `AuthService`.
  - `auth.controller.ts`: `POST /api/auth/register` (201 + cookie), `POST /api/auth/login` (200 + cookie), `POST /api/auth/logout` (204, очистка cookie; идемпотентно), `GET /api/auth/me` (200/401).
- **Задачи.** `TasksController` под `@UseGuards(AuthGuard)`. Сервис и репозиторий принимают `userId` первым аргументом; все SQL-запросы фильтруют `WHERE user_id = ?`; чужая задача неотличима от несуществующей (404 «Задача не найдена»). Порядок — `created_at DESC, rowid DESC`. `PATCH` меняет только `completed`, `DELETE` возвращает 204.
- **Конфигурация.** `src/bootstrap.ts` (`configureApp`): префикс, validation pipe, CORS с `credentials: true` (при `CORS_ORIGINS=*` origin отражается) — используется и в `main.ts`, и в e2e. `process.loadEnvFile('.env')` в `main.ts`, переменные окружения приоритетнее. `enableShutdownHooks()` закрывает БД.
- **Env:** `PORT` (3000), `DATABASE_PATH` (`data/tasks.sqlite` или `:memory:`), `CORS_ORIGINS`, `COOKIE_SECURE` (`false`).

Структура:

```
backend/src/
├── main.ts                     bootstrap, .env, shutdown hooks
├── bootstrap.ts                configureApp(app): prefix, validation pipe, CORS
├── app.module.ts               DatabaseModule + AuthModule + TasksModule + health
├── health.controller.ts        GET /api/health
├── database/
│   ├── database.module.ts      @Global
│   └── database.service.ts     DatabaseSync, схема и миграции
├── auth/
│   ├── auth.module.ts
│   ├── auth.controller.ts      register / login / logout / me
│   ├── auth.service.ts         регистрация, вход, сессии
│   ├── auth.repository.ts      users + sessions, claimOrphanTasks
│   ├── auth.guard.ts           проверка cookie сессии
│   ├── current-user.decorator.ts
│   ├── auth.schemas.ts         Zod-схемы + типы DTO
│   ├── auth.types.ts           AuthUser, AuthUserWithPassword
│   ├── cookies.ts              имя cookie, TTL, парсер, хеш токена, опции
│   ├── password.util.ts        scrypt-хеш и проверка
│   └── password.util.spec.ts
└── tasks/
    ├── tasks.module.ts         импортирует AuthModule
    ├── tasks.controller.ts     @UseGuards(AuthGuard), @CurrentUser()
    ├── tasks.service.ts        логика в контексте userId
    ├── tasks.repository.ts     SQL с user_id
    ├── tasks.schemas.ts        Zod-схемы + типы DTO
    ├── task.model.ts           доменная модель Task
    └── tasks.service.spec.ts
backend/test/
└── tasks.e2e-spec.ts           auth + tasks + персистентность + миграция
```

### Фронтенд

- React 19 + TypeScript + Vite 8, без внешнего роутера и state-менеджера. `src/App.tsx`: `/` (и любой неизвестный путь) → `LandingPage`, `/app` и `/app/` → `AppPage`; слушает `popstate`, переходы по CTA — обычные `<a href="/app">`.
- **Сеть.** `src/api/http.ts` — общий `request<T>` с `credentials: 'include'`, `ApiError` (со `status`), `getErrorMessage`, `API_BASE_URL`. `src/api/auth.ts` — `authApi.me/register/login/logout`; `src/api/tasks.ts` — `tasksApi.list/create/setCompleted/remove` (реэкспортирует `ApiError`, `getErrorMessage`).
- **Сессия.** `src/hooks/useAuth.ts`: статусы `loading | authenticated | anonymous | error`, проверка `/auth/me` (401 → `anonymous`, иная ошибка → `error`), `register` (409 → ошибка с `field: 'login'`), `login`, `logout` (чистит состояние даже при сетевой ошибке), `expireSession`. При размонтировании/StrictMode запросы защищены счётчиком и `mountedRef`.
- **Страницы.**
  - `src/pages/AppPage.tsx` — шлюз `/app`: вызывает `usePageMeta(TODO_APP_META)` (заголовок «Мой список — Список задач», `noindex, nofollow`), затем показывает `AuthLoadingScreen`, `AuthErrorScreen` (кнопка «Попробовать снова»), `AuthScreen` (аноним) или `TodoApp` (авторизован). Хранит режим входа/регистрации (`register` по умолчанию; после выхода или истечения сессии — `login`), передаёт `onUnauthorized` в `TodoApp`.
  - `src/pages/AuthPage.tsx` — `AuthScreen` (вкладки «Регистрация / Вход», формы, валидация, ошибки, переключение вкладок), `AuthLoadingScreen`, `AuthErrorScreen`; экспортирует `AuthMode`. Тексты ошибок клиента совпадают с серверными. `RegisterForm` отправляет `{ login: trim, password, passwordConfirm }`, `LoginForm` — `{ login: trim, password }`.
  - `src/pages/TodoApp.tsx` — список задач для авторизованного пользователя (`props: user, onLogout, onUnauthorized?`): фильтр, прогресс, добавление/отметка/удаление, шапка с датой, аватаром-инициалом, логином и кнопкой «Выйти» (`aria-label="Выйти из аккаунта"`; на экранах ≤400 px остаётся иконка). Мета-теги устанавливает `AppPage`, не `TodoApp`.
  - `src/pages/LandingPage.tsx` + `landingContent.ts` + `src/landing.css`: лендинг, FAQ (11 вопросов), мета и JSON-LD.
- **Компоненты.** `src/components/auth/PasswordField.tsx` — поле пароля с кнопкой-глазком: `type` переключается `password ↔ text`, `aria-label` «Показать/Скрыть пароль» и «Показать/Скрыть повтор пароля», `aria-pressed`, независимая видимость, `aria-invalid`/`aria-describedby`. `src/components/landing/CtaLink.tsx` — кнопка «Начать список» → `/app` с `data-cta`/`data-cta-location`; `HeroDemo.tsx` — демо без API с бейджем «Демо без входа». Остальные компоненты — `AddTaskForm`, `FilterTabs`, `ProgressSummary`, `TaskItem`, `TaskList`, `ErrorToast`, `Icons`.
- **Задачи.** `src/hooks/useTasks.ts` — загрузка/добавление/оптимистичные toggle и delete с откатом; при 401 в любом запросе вызывает `onUnauthorized` и не показывает ошибку загрузки. `usePageMeta.ts` управляет `title`, description, robots, OG/Twitter и JSON-LD `#page-jsonld`; `utils/date.ts` — русские дата/день недели.
- **Стили.** `src/index.css` — переменные, приложение, шапка (включая `.topbar-actions`, `.user-menu`, `.logout-button`); `src/landing.css` — лендинг (префикс `lp-`); `src/auth.css` — экран входа/регистрации (префикс `auth-`). Шрифты Golos Text и Lora — локально через `@fontsource-variable/*`.
- `VITE_API_BASE_URL` (по умолчанию `/api`); в dev и `npm run preview` Vite проксирует `/api` на `http://localhost:3000` (`VITE_API_PROXY_TARGET`).

Структура:

```
frontend/src/
├── main.tsx
├── App.tsx                 маршрутизация / ↔ /app
├── App.test.tsx            маршрутизация, мета-теги, анонимный /app
├── index.css               стили приложения + общие CSS-переменные
├── landing.css             стили лендинга (lp-)
├── auth.css                стили экрана входа/регистрации (auth-)
├── api/
│   ├── http.ts             request<T>, ApiError, getErrorMessage, credentials: include
│   ├── auth.ts             authApi.me / register / login / logout
│   ├── auth.test.ts
│   ├── tasks.ts            tasksApi
│   └── tasks.test.ts
├── hooks/
│   ├── useAuth.ts          сессия, регистрация, вход, выход, expireSession
│   ├── useTasks.ts         задачи, оптимистичные операции, 401 → onUnauthorized
│   └── usePageMeta.ts      title, description, robots, JSON-LD по маршруту
├── pages/
│   ├── LandingPage.tsx         лендинг
│   ├── LandingPage.test.tsx
│   ├── landingContent.ts       FAQ_ITEMS, мета, LANDING_JSON_LD
│   ├── AppPage.tsx             шлюз /app: загрузка / ошибка / AuthScreen / TodoApp
│   ├── AppPage.test.tsx        глазок, валидация, регистрация, вход, выход, сессии
│   ├── AuthPage.tsx            AuthScreen, AuthLoadingScreen, AuthErrorScreen, PasswordField-формы
│   ├── TodoApp.tsx             личный список задач
│   └── TodoApp.test.tsx
├── components/
│   ├── auth/PasswordField.tsx  поле пароля с глазком
│   ├── landing/
│   │   ├── CtaLink.tsx
│   │   └── HeroDemo.tsx
│   ├── AddTaskForm.tsx
│   ├── FilterTabs.tsx
│   ├── ProgressSummary.tsx
│   ├── TaskItem.tsx
│   ├── TaskList.tsx
│   ├── ErrorToast.tsx
│   └── Icons.tsx
├── utils/date.ts
└── test/setup.ts
```

### Docker

- `compose.yaml` (project `name: todoai`): сервисы `backend` и `frontend`, сеть Compose, named volume `todoai-data` с фиксированным именем. Наружу публикуется только `frontend` (`${APP_PORT:-8080}:80`); `backend` доступен только внутри сети на `3000` (`expose`).
- `backend/Dockerfile`: `deps` (`npm ci --omit=dev`) → `build` (`npm ci --include=dev`, `nest build`) → `runtime` (`node:24-alpine`, `dist/`, production-`node_modules`, `package.json` для `"type": "module"`, пользователь `node` uid 1000, `/data` принадлежит `node`). Env: `NODE_ENV=production`, `PORT=3000`, `DATABASE_PATH=/data/tasks.sqlite`, `CORS_ORIGINS` и `COOKIE_SECURE` из корневого `.env` (по умолчанию CORS выключен, `COOKIE_SECURE=false`). Healthcheck — `node -e "fetch('http://127.0.0.1:3000/api/health')..."`.
- `frontend/Dockerfile`: `node:24-alpine` собирает Vite с build-arg `VITE_API_BASE_URL` (по умолчанию и в compose `/api`), затем `nginx:alpine` с `frontend/nginx/default.conf`; healthcheck — `wget http://127.0.0.1/healthz`.
- `frontend/nginx/default.conf`: `try_files $uri $uri/ /index.html` — SPA-fallback для `/app`; `location /api/` проксирует на `http://todoai-backend:3000` (уникальный сетевой алиас сервиса `backend` в сети `default`; имя `backend` в общей сети `aidreams` занято бэкендом AiDreamsStudio) без переписывания пути через переменную `$api_upstream` и `resolver 127.0.0.11 valid=10s ipv6=off`; `/assets/*` — `immutable`-кэш, `index.html` — `no-cache`; gzip; security-заголовки (`add_header` в location перекрывает серверные — повторяйте их). Cookie сессии same-origin через nginx работают без CORS.
- В `compose.yaml` у backend `init: true`, у обоих сервисов `no-new-privileges:true`, `restart: unless-stopped`, ротация логов json-file (10 МБ × 3); `frontend` стартует после `backend` в состоянии `healthy`.
- В Docker используется БД в томе `/data` (пользователи, сессии, задачи), а не локальный `backend/data/tasks.sqlite`. Том переживает `restart`, `down`, `up --build`; удаляется только `docker compose down -v`. Бэкапы и восстановление — в `docs/docker.md`.
- **Интеграция с AiDreamsStudioDevops.** `compose.aidreams.yaml` — override для поддомена `todoai.aidreamsstudio.ru`: `frontend` получает сеть `aidreams` с DNS-алиасом `todoai` (плюс остаётся в `default` для доступа к `todoai-backend:3000`; уникальный алиас обязателен, иначе `backend` резолвится в чужой бэкенд из `aidreams`), `ports: !reset []` убирает публикацию 8080, `backend` получает `COOKIE_SECURE=true` (по умолчанию; переопределяется переменной окружения). Общий nginx в `AiDreamsStudioDevops` (`TODOAI_DOMAIN`) проксирует на `http://todoai:80` и терминирует TLS. Самостоятельный `docker compose up` не должен ломаться — проверяйте оба варианта (`docker compose config` и `docker compose -f compose.yaml -f compose.aidreams.yaml config`).
- После изменения кода или `package-lock.json` нужна пересборка (`docker compose up --build -d`). Меняя nginx, compose, переменные или схему БД, обновляйте `docs/docker.md` и `.env.example`.

## Поведение и инварианты

### Аккаунты и доступ

- Регистрация: логин 3–32 символа (`[\p{L}\p{N}._-]`, обрезается, уникален без учёта регистра), пароль 6–72 символа, `passwordConfirm` совпадает с паролем. Клиент и сервер проверяют это независимо; тексты ошибок синхронизированы.
- Успешная регистрация/вход сразу открывает сессию (HttpOnly-cookie на 30 дней). `GET /api/auth/me` восстанавливает пользователя после обновления страницы.
- Пароль показывается/скрывается независимо в каждом парольном поле кнопкой с глазком; `aria-label` меняется между «Показать …» и «Скрыть …».
- Занятый логин (409) показывается под полем «Логин»; неверный пароль/логин (401) — общим алертом формы «Неверный логин или пароль».
- Выход удаляет сессию в БД и очищает cookie; после выхода старая cookie не работает. Если API вернул 401 во время работы, `useTasks` вызывает `onUnauthorized`, `AppPage` сбрасывает сессию и открывает вкладку «Вход».
- Все запросы `/api/tasks` требуют сессии и работают только с задачами её владельца; чужая задача → 404. Никогда не возвращайте задачи без фильтра `user_id`.
- Миграция: задачи без `user_id` достаются первому зарегистрированному пользователю. Не удаляйте этот механизм без замены (иначе старые данные «пропадут»).

### Задачи

- Заголовок задачи: строка, после `trim()` от 1 до 200 символов. Сервер нормализует пробелы по краям сам; клиент дублирует проверку для мгновенной подсказки.
- `PATCH /api/tasks/:id` меняет только `completed` (boolean) и обновляет `updatedAt`. Повторный вызов с тем же значением идемпотентен и возвращает 200.
- `DELETE` возвращает 204 без тела; повторное удаление — 404.
- Переключатель выполнения и удаление на клиенте оптимистичны: UI меняется сразу, при ошибке происходит откат, а пользователь видит уведомление. Пока запрос в полёте, повторные действия с этой задачей заблокированы.
- Добавление не оптимистично: задача появляется после ответа сервера (201). Ошибка добавления показывается под формой.
- Фильтры «Все / В работе / Готово» работают на клиенте и не меняют порядок задач. После успешного добавления фильтр переключается на «Все».
- Ошибка первичной загрузки показывает отдельное состояние с кнопкой «Попробовать снова»; форма при этом заблокирована.
- Доступность: нативные чекбоксы с видимой кастомной обводкой, кнопки с `aria-label`, `aria-pressed` у фильтров и переключателей, `role="progressbar"` у прогресса, `role="alert"` у ошибок, `aria-invalid`/`aria-describedby` у полей форм, видимый focus-ring, поддержка `prefers-reduced-motion`.

### Лендинг

- Один оффер, одна аудитория, одно основное действие. Все основные CTA называются «Начать список» и ведут на `/app` (шапка, hero, финальный блок); вторичная ссылка «Как это работает» — только якорь `#how`. Не добавляйте конкурирующие CTA.
- Лендинг не должен обещать того, чего нет: **не писать «без регистрации» или «0 регистраций»** — регистрация есть. Актуальные обещания: бесплатно, без почты и подтверждений, без карты; личный список; глазок для пароля; честное предупреждение, что восстановления пароля нет.
- Демо в hero работает на локальном состоянии, не вызывает API, имеет бейдж «Демо без входа»; подпись говорит, что данные не сохранятся, а настоящий список откроется после регистрации.
- Не добавлять выдуманные отзывы, логотипы, рейтинги и метрики. Доказательства — живое демо, факты `4 / 0 / 1 / F5` и честность об ограничениях.
- Тексты FAQ менять только в `FAQ_ITEMS`: из него собирается JSON-LD. Меняя оффер, CTA, факты или условия регистрации, обновляйте `docs/landing.md`.
- Мета-теги и JSON-LD — через `usePageMeta` (AppPage и LandingPage); лендинг индексируется, `/app` закрыт `noindex, nofollow`. Статические meta в `index.html` соответствуют лендингу.
- Production-хостинг статики должен поддерживать SPA-fallback на `index.html` для `/app`. Для SEO-предсказуемости в будущем желателен пререндер лендинга.

## Соглашения

- Язык интерфейса, сообщений об ошибках API и документации — русский. Код, имена файлов и комментарии — по общим правилам TypeScript/NestJS; комментарии только там, где объясняют неочевидное.
- Не добавлять ORM, глобальный state-менеджер, UI-библиотеку, внешние auth-библиотеки без явной необходимости и обновления `docs/decisions.md`.
- **Безопасность аккаунтов:** пароли только через `hashPassword`/`verifyPassword` (`scrypt` + соль + `timingSafeEqual`); не логировать пароли и токены; в БД — только хеш токена сессии; cookie только HttpOnly/SameSite=Lax; не раскрывать, существует ли логин, при ошибке входа. Меняя правила логина/пароля, синхронизируйте `auth.schemas.ts`, `AuthPage.tsx`, `landingContent.ts`, `docs/api.md` и `docs/landing.md`.
- Новые поля задачи, пользователя или эндпоинты требуют обновления: Zod-схем/модели, репозиториев, `docs/api.md`, типов и клиента фронтенда.
- Формат ошибок API — стандартный для Nest: `{ statusCode, error, message }`, где `message` — строка или массив строк. `StandardSchemaValidationPipe` отдаёт чистые сообщения схем без префикса поля.
- Секреты и локальные данные не коммитить: `backend/data/`, `.env`, `backups/`, `node_modules/`, `dist/` в `.gitignore`.
- В обоих пакетах есть `.npmrc` с `include=dev`, чтобы `npm install` не пропускал devDependencies при `NODE_ENV=production` в окружении. Для продакшен-установки используйте `npm ci --omit=dev`.
- Docker-образы не публикуют backend наружу и не содержат TLS: для публичного доступа ставьте стек за HTTPS-reverse-proxy и включайте `COOKIE_SECURE=true`.

## Проверка изменений

Минимальный набор перед сдачей:

```bash
cd backend  && npm run build && npm test && npm run test:e2e
cd frontend && npm run build && npm test
# Docker (из корня; требует запущенного Docker daemon)
docker compose config -q && docker compose build && docker compose up -d --wait
curl -fsS http://localhost:8080/api/health
docker compose down            # для проверки персистентности: down без -v и снова up -d --wait
```

Для ручной проверки: поднять оба сервера и открыть `http://localhost:5173` — лендинг (первый экран, демо, FAQ, CTA «Начать список» → `/app`), затем на `/app`: регистрация с несовпадением паролей и переключением глазка у обоих парольных полей → успешная регистрация → добавление, отметка, удаление, обновление страницы → выход → неверный пароль → вход. Проверить второго пользователя в другом браузерном контексте (не видит чужие задачи) и вёрстку на 320–1440 px. Для Docker-стека те же проверки на `http://localhost:8080` / `http://localhost:8080/app` и сохранение пользователей, сессии и задач после `docker compose restart` и `docker compose down && docker compose up -d --wait`. Полезные curl-проверки — в `docs/api.md`, стратегия лендинга — в `docs/landing.md`, Docker — в `docs/docker.md`.

## Ограничения MVP и возможные следующие шаги

Не входят в текущую версию: подтверждение почты/телефона, восстановление и смена пароля, rate limiting и защита от перебора пароля, несколько списков на аккаунт, редактирование текста задачи, дедлайны и приоритеты, перетаскивание, совместная работа, офлайн-режим, пагинация, мягкое удаление и корзина. В Docker-поставке также нет HTTPS-терминации, автоматических бэкапов и горизонтального масштабирования backend (SQLite на локальном томе, одна реплика). Подробнее — в `docs/features.md` и `docs/docker.md`.
