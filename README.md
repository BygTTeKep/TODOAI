# Список задач

Веб-сайт «Список задач»: конверсионный лендинг на `/` и личный список задач на `/app`. Регистрация по логину и паролю, добавление дел, отметка выполненного и удаление ненужного. Задачи хранятся на сервере в SQLite, привязаны к аккаунту и остаются на месте после обновления страницы и перезапуска бэкенда.

![Стек](https://img.shields.io/badge/backend-NestJS%2012%20%2B%20SQLite-22543d) ![Стек](https://img.shields.io/badge/frontend-Vite%208%20%2B%20React%2019-d95d39) ![Docker](https://img.shields.io/badge/docker%20compose-ready-2496ed)

## Возможности

**Лендинг (`/`)**
- Оффер «Меньше в голове. Больше сделано.», живое интерактивное демо списка и единое основное действие «Начать список» → `/app` (в шапке, hero и финальном блоке).
- Секции «Проблема → решение», 4 выгоды, 3 шага, «Внутри / Сознательно нет» с фактами, FAQ из 11 вопросов и финальный CTA.
- Честные доказательства без выдуманных отзывов: живое демо без входа, проверяемые факты и предупреждение об отсутствии восстановления пароля.
- SEO/AEO: `title`, description, Open Graph/Twitter, JSON-LD `WebApplication` + `FAQPage`; `/app` закрыт от индексации.
- Адаптив от 320 px, доступные `<details>` для FAQ, CTA с `data-cta`-разметкой для будущей аналитики.

**Аккаунт и приложение (`/app`)**
- Регистрация: логин (3–32 символа), пароль (от 6 символов), повтор пароля; у каждого парольного поля есть кнопка-глазок для показа и скрытия символов.
- Вход по логину и паролю, выход из аккаунта, сохранение сессии на 30 дней в HttpOnly-cookie; пароли хранятся как `scrypt`-хеши.
- Личные списки: каждый пользователь видит и меняет только свои задачи; чужие задачи недоступны (404).
- Добавление задачи (кнопка или `Enter`), проверка на пустой текст и лимит 200 символов.
- Отметка выполненных задач и возврат в работу — оптимистично, с откатом при ошибке.
- Удаление задач — оптимистично, с восстановлением строки при ошибке.
- Серверное хранение: SQLite через встроенный `node:sqlite`, без ORM и нативных зависимостей.
- Фильтры «Все / В работе / Готово», счётчики и прогресс-бар.
- Состояния загрузки, пустых списков и ошибок, тост с причиной сбоя, повтор загрузки.
- Адаптивная вёрстка (проверено от 320 px), доступность с клавиатуры, локальные шрифты Golos Text и Lora.
- Тесты бэкенда (Vitest + supertest) и фронтенда (Vitest + Testing Library).

## Быстрый старт

### Вариант 1 — Docker Compose (весь стек одной командой)

Нужен только Docker с плагином Compose v2; Node.js на хосте не требуется.

```bash
# из корня репозитория
cp .env.example .env   # необязательно: APP_PORT=8080, CORS_ORIGINS, COOKIE_SECURE
docker compose up --build -d
docker compose ps
```

- Лендинг — [http://localhost:8080](http://localhost:8080)
- Приложение — [http://localhost:8080/app](http://localhost:8080/app)
- API — через nginx: [http://localhost:8080/api/health](http://localhost:8080/api/health)

```bash
docker compose down       # остановить; данные в томе todoai-data сохраняются
docker compose down -v    # остановить и удалить том с задачами
APP_PORT=8090 docker compose up -d   # другой порт на хосте
```

Внутри собираются два multi-stage образа: NestJS API (`node:24-alpine`, non-root, healthcheck) и фронтенд (`node:24-alpine` → `nginx:alpine` со статикой, SPA-fallback для `/app` и прокси `/api/`). Том `todoai-data` хранит SQLite в `/data`. Подробности, бэкапы и устранение неполадок — в [home/docs/docker.md](./home/docs/docker.md).

**Поддомен `todoai.aidreamsstudio.ru`.** Для работы за общим nginx [AiDreamsStudioDevops](../AiDreamsStudio/AiDreamsStudioDevops/README.md) используется override `compose.aidreams.yaml`: он подключает `frontend` к сети `aidreams` с DNS-алиасом `todoai`, снимает публикацию порта 8080 и включает `COOKIE_SECURE=true` для HTTPS-cookie.

```bash
docker compose -f compose.yaml -f compose.aidreams.yaml up -d --build
```

DNS-запись, сертификат Let's Encrypt, `TODOAI_DOMAIN` в `.env` devops-репозитория и переключение `NGINX_MODE` — в [README AiDreamsStudioDevops](../AiDreamsStudio/AiDreamsStudioDevops/README.md) и [home/docs/docker.md](./home/docs/docker.md).

### Вариант 2 — локальная разработка

Требуется **Node.js 24+** (проверено на Node 26.13) и npm.

```bash
# Терминал 1 — API на http://localhost:3000
cd backend
npm install
npm run start:dev

# Терминал 2 — интерфейс на http://localhost:5173
cd frontend
npm install
npm run dev
```

Откройте [http://localhost:5173](http://localhost:5173) — это лендинг; приложение «Список задач» доступно на [http://localhost:5173/app](http://localhost:5173/app). Vite проксирует `/api` на бэкенд.

> Каталог `backendm` из исходной формулировки трактуется как опечатка: в корне уже были созданы `backend/` и `frontend/`, реализация находится в них.

## Маршруты

| Путь | Страница | Индексация |
| --- | --- | --- |
| `/` | Конверсионный лендинг | `index, follow`, JSON-LD |
| `/app` (и `/app/`) | Регистрация/вход или личный «Список задач» (если сессия активна) | `noindex, nofollow` |

Для production-хостинга статики нужен SPA-fallback на `index.html` для `/app` (например, `try_files $uri $uri/ /index.html` в nginx). Vite dev и preview уже поддерживают оба маршрута.

## Структура

```
.
├── compose.yaml          Docker Compose: backend + frontend (nginx) + том todoai-data
├── compose.aidreams.yaml override для поддомена todoai.aidreamsstudio.ru (сеть aidreams)
├── .env.example          APP_PORT и CORS_ORIGINS для compose
├── backend/              NestJS 12 (ESM) + node:sqlite
│   ├── Dockerfile        multi-stage: deps → build → runtime (node:24-alpine, non-root)
│   ├── .dockerignore
│   ├── src/
│   ├── test/tasks.e2e-spec.ts
│   └── .env.example
├── frontend/             Vite 8 + React 19 + TypeScript
│   ├── Dockerfile        multi-stage: Vite build → nginx:alpine
│   ├── .dockerignore
│   ├── nginx/default.conf    статика, SPA-fallback, прокси /api/, кэш и gzip
│   ├── src/
│   │   ├── App.tsx             маршрутизация / и /app
│   │   ├── pages/              LandingPage, AuthPage, AppPage, TodoApp, landingContent
│   │   ├── components/         компоненты приложения, auth/PasswordField, landing/*
│   │   ├── hooks/              useAuth, useTasks, usePageMeta
│   │   ├── landing.css, auth.css
│   │   └── api/                http.ts, auth.ts, tasks.ts
│   └── .env.example
├── home/
│   ├── CLAUDE.md         инструкция для агентов и разработчиков
│   ├── docs/
│   │   ├── features.md   функции MVP, критерии приёмки, ограничения
│   │   ├── decisions.md  архитектурные решения и альтернативы
│   │   ├── api.md        контракт REST API
│   │   ├── landing.md    стратегия, тексты, SEO/AEO и аналитика лендинга
│   │   ├── docker.md     Docker/Compose: запуск, nginx, том, бэкапы, проверка
│   │   └── skills.md     каталог скиллов для агентов
│   ├── .agents/skills/landing-page/  скилл landing-page из boraoztunc/skills (MIT)
│   └── .claude/skills/landing-page → ../../.agents/skills/landing-page
└── README.md
```

## Команды

### Бэкенд (`backend/`)

| Команда | Что делает |
| --- | --- |
| `npm run start:dev` | Dev-сервер с watch-режимом на `PORT` (3000) |
| `npm run build` | Сборка в `dist/` |
| `npm run start:prod` | Запуск собранного приложения (`node dist/main.js`) |
| `npm test` | Юнит-тесты сервиса |
| `npm run test:e2e` | E2E-тесты HTTP API, включая перезапуск с тем же файлом БД |
| `npm run typecheck` | Проверка типов |

### Фронтенд (`frontend/`)

| Команда | Что делает |
| --- | --- |
| `npm run dev` | Vite dev-сервер на `http://localhost:5173` с прокси `/api` |
| `npm run build` | `tsc -b` и production-сборка в `dist/` |
| `npm run preview` | Просмотр production-сборки на `http://localhost:4173` (прокси `/api` сохранён) |
| `npm test` | Тесты компонентов и API-клиента |
| `npm run typecheck` | Проверка типов |

## API

| Метод | Путь | Назначение | Ответ |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Проверка сервиса | `200 { "status": "ok" }` |
| `GET` | `/api/tasks` | Список задач (новые сверху) | `200 Task[]` |
| `POST` | `/api/tasks` | Создать задачу `{ "title": "..." }` | `201 Task` |
| `PATCH` | `/api/tasks/:id` | Изменить статус `{ "completed": true }` | `200 Task` |
| `DELETE` | `/api/tasks/:id` | Удалить задачу | `204` |

Полный контракт, коды ошибок и примеры `curl` — в [home/docs/api.md](./home/docs/api.md).

## Настройка

### Бэкенд

Файл `backend/.env` подхватывается автоматически (пример — `backend/.env.example`):

| Переменная | По умолчанию | Описание |
| --- | --- | --- |
| `PORT` | `3000` | Порт API |
| `DATABASE_PATH` | `data/tasks.sqlite` | Файл SQLite относительно `backend/`; `:memory:` — в памяти |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Разрешённые origin через запятую; `*` — все |
| `COOKIE_SECURE` | `false` | `true` — флаг `Secure` у cookie сессии (только при работе через HTTPS) |

### Фронтенд

Переменные задаются в `frontend/.env` (пример — `frontend/.env.example`):

| Переменная | По умолчанию | Описание |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api` | База API для сборки |
| `VITE_API_PROXY_TARGET` | `http://localhost:3000` | Куда dev/preview-сервер проксирует `/api` |

## Тесты

```bash
cd backend  && npm test && npm run test:e2e
cd frontend && npm test
```

- Бэкенд: 8 юнит-тестов (сервис задач и хеширование паролей) и 38 e2e-тестов (регистрация, вход, выход, cookie, валидация, изоляция задач между пользователями, CRUD, 400/401/404/409, миграция старой БД, сохранение пользователей/сессий/задач после перезапуска приложения).
- Фронтенд: 47 тестов — 12 тестов API-клиентов (`auth` и `tasks`), 16 сценариев приложения, 8 сценариев экрана входа/регистрации и сессии (глазок, валидация, регистрация, занятый логин, вход, ошибки, выход, истечение сессии), 7 тестов лендинга и 4 теста маршрутизации и мета-тегов.

## Ограничения MVP

Один личный список на аккаунт без редактирования текста задач, дедлайнов, приоритетов и корзины. В регистрации нет подтверждения почты и восстановления пароля — пароль нужно сохранить; также пока нет rate limiting и смены пароля. Для публичного развёртывания нужен HTTPS-reverse-proxy и `COOKIE_SECURE=true`; бэкапы тома `todoai-data` выполняются вручную. Подробнее — в [home/docs/features.md](./home/docs/features.md), [home/docs/api.md](./home/docs/api.md) и [home/docs/docker.md](./home/docs/docker.md).

## Документация

- [home/CLAUDE.md](./home/CLAUDE.md) — инструкция для агентов и разработчиков.
- [home/docs/features.md](./home/docs/features.md) — функции, сценарии и критерии приёмки.
- [home/docs/decisions.md](./home/docs/decisions.md) — принятые решения и альтернативы.
- [home/docs/api.md](./home/docs/api.md) — REST API, аутентификация, cookie, коды ошибок и примеры запросов.
- [home/docs/landing.md](./home/docs/landing.md) — конверсионная стратегия лендинга: оффер, аудитория, структура, тексты, CTA, SEO/AEO, метрики и A/B-идеи.
- [home/docs/docker.md](./home/docs/docker.md) — Docker Compose: архитектура контейнеров, nginx, том данных, бэкапы, проверка и устранение неполадок.
- [home/docs/skills.md](./home/docs/skills.md) — установленные скиллы, включая [landing-page](https://github.com/boraoztunc/skills/tree/main/landing-page).
