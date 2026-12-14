# Docker и Docker Compose

Одна команда `docker compose up --build -d` собирает и запускает всё приложение: API, лендинг, SPA-приложение и SQLite-хранилище.

## Что собирается

| Компонент | Образ / ресурс | Назначение | Доступ |
| --- | --- | --- | --- |
| `backend` | `todoai-backend:local` на базе `node:24-alpine` | NestJS API + SQLite | порт `3000` только во внутренней сети Compose |
| `frontend` | `todoai-frontend:local`: сборка на `node:24-alpine` → `nginx:alpine` | статика лендинга и приложения, reverse proxy `/api/` | `${APP_PORT:-8080}` → `80` |
| `todoai-data` | named volume | файл БД `/data/tasks.sqlite`: пользователи, сессии и задачи | только внутри контейнера `backend` |

### Схема

```
Браузер → http://localhost:8080 → nginx:80 (контейнер frontend)
                                  ├─ /, /app, /assets/* → /usr/share/nginx/html + SPA-fallback
                                  └─ /api/* → proxy_pass → todoai-backend:3000 → SQLite (/data/tasks.sqlite)
                                                                          └─ volume todoai-data
```

- **Backend** (`backend/Dockerfile`) — multi-stage:
  - `deps`: `npm ci --omit=dev` — только production-зависимости;
  - `build`: `npm ci --include=dev` + `npm run build` (NestJS → `dist/`);
  - `runtime`: `node:24-alpine`, только `dist/`, production `node_modules` и `package.json` (нужен для `"type": "module"`), пользователь `node` (uid 1000), `NODE_ENV=production`, `PORT=3000`, `DATABASE_PATH=/data/tasks.sqlite`. Сессии хранятся в той же БД и передаются в HttpOnly-cookie `todoai_session`; за HTTPS включайте `COOKIE_SECURE=true`.
  - Healthcheck: `fetch('http://127.0.0.1:3000/api/health')` средствами Node.
- **Frontend** (`frontend/Dockerfile`) — multi-stage:
  - `build`: `npm ci --include=dev` + `npm run build` с build-arg `VITE_API_BASE_URL=/api`;
  - `runtime`: `nginx:alpine` с конфигом `frontend/nginx/default.conf`; статика в `/usr/share/nginx/html`.
  - Healthcheck: `wget http://127.0.0.1/healthz`.
- **Nginx** (`frontend/nginx/default.conf`):
  - SPA-fallback `try_files $uri $uri/ /index.html` — `/app` и любой другой путь отдают `index.html`, поэтому прямой заход и обновление страницы на `/app` работают;
  - `/api/` проксируется на `http://todoai-backend:3000` без переписывания пути; адрес резолвится через встроенный DNS Docker (`resolver 127.0.0.11 valid=10s`) с переменной `$api_upstream`, поэтому nginx переживает перезапуск backend и стартует независимо от порядка запуска. `todoai-backend` — уникальный сетевой алиас сервиса `backend` в сети `default` (задан в `compose.yaml`): имя `backend` в общей сети `aidreams` занято Go-бэкендом AiDreamsStudio, а frontend TODOAI подключён к обеим сетям, поэтому без уникального алиаса `/api/*` уходили бы в чужой контейнер и получали `404 page not found`;
  - `/healthz` — служебный ответ `ok` для healthcheck, не пишется в access log;
  - `/assets/*` — `Cache-Control: public, max-age=31536000, immutable` (хешированные имена Vite), `index.html` — `no-cache`;
  - gzip для текстовых ресурсов; заголовки `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`; `server_tokens off`.
- **Compose** (`compose.yaml`):
  - `frontend` стартует после `backend` в состоянии `healthy` (`depends_on: condition: service_healthy`);
  - у `backend` включены `init: true` (корректная обработка сигналов и зомби-процессов) и `no-new-privileges:true`;
  - ротация логов json-file: 10 МБ × 3 файла на сервис;
  - `restart: unless-stopped` для обоих сервисов;
  - порт `backend` наружу не публикуется — API доступен только через nginx на том же origin, поэтому CORS для штатной работы не нужен.

## Быстрый старт

Требования: Docker Engine с плагином Compose v2 (`docker compose`), доступ в интернет для первой сборки (образы `node:24-alpine`, `nginx:alpine` и `npm ci`).

```bash
# из корня репозитория
cp .env.example .env   # необязательно: APP_PORT и CORS_ORIGINS
docker compose up --build -d
docker compose ps
```

Открыть:

- лендинг — [http://localhost:8080](http://localhost:8080)
- приложение — [http://localhost:8080/app](http://localhost:8080/app)
- проверка API — [http://localhost:8080/api/health](http://localhost:8080/api/health)

Остановить:

```bash
docker compose down       # контейнеры и сеть удаляются, том todoai-data с задачами остаётся
docker compose down -v    # остановить и удалить также том с данными (задачи будут потеряны)
```

Другие порты и пересборка:

```bash
APP_PORT=8090 docker compose up -d          # приложение на http://localhost:8090
docker compose up --build -d                # пересобрать образы после изменений кода
docker compose logs -f backend frontend     # смотреть логи
docker compose restart backend              # перезапустить только API
```

## Подключение к AiDreamsStudioDevops (todoai.aidreamsstudio.ru)

Для публикации на поддомене `todoai.aidreamsstudio.ru` через общий nginx проекта
[AiDreamsStudioDevops](/home/alex/thecreator/AiDreamsStudio/AiDreamsStudioDevops/README.md) используется
override-файл `compose.aidreams.yaml`:

```bash
# из корня TODOAI; сеть aidreams должна существовать (её создаёт бэкенд AiDreamsStudio)
docker compose -f compose.yaml -f compose.aidreams.yaml up -d --build
```

Что меняет override по сравнению с самостоятельным запуском:

- `frontend` подключается к внешней сети `aidreams` с DNS-алиасом `todoai` и остаётся в собственной сети
  (`default`), чтобы по-прежнему ходить в `todoai-backend:3000`; общий nginx проксирует `http://todoai:80`.
- публикация порта 8080 снимается (`ports: !reset []`) — наружу смотрит только общий nginx на 80/443;
- `backend` получает `COOKIE_SECURE=true` (по умолчанию; можно переопределить переменной окружения
  `COOKIE_SECURE=false` только для отладочного HTTP) — за HTTPS cookie сессии уходит с флагом `Secure`.

Общий nginx (`AiDreamsStudioDevops`) терминирует TLS и проксирует весь трафик поддомена на `todoai:80`;
дальше nginx фронтенда отдаёт статику и сам проксирует `/api/` на `todoai-backend:3000` (уникальный алиас, не конфликтующий с `backend` из AiDreamsStudio в сети `aidreams`). `/api` и cookie
`todoai_session` работают same-origin. DNS-запись `todoai.aidreamsstudio.ru`, выпуск сертификата Let's Encrypt,
`TODOAI_DOMAIN` в `.env` devops-репозитория и переключение `NGINX_MODE` описаны в README devops
(раздел «Новый сайт (пример — «Список задач», TODOAI)»).

Проверка объединённой конфигурации без запуска:

```bash
docker compose -f compose.yaml -f compose.aidreams.yaml config
```

Самостоятельный запуск `docker compose up -d --build` (порт 8080) при этом не меняется.

## Переменные

| Переменная | Где задаётся | По умолчанию | Назначение |
| --- | --- | --- | --- |
| `APP_PORT` | `.env` в корне или окружение shell | `8080` | Порт на хосте, на который nginx публикует приложение |
| `CORS_ORIGINS` | `.env` в корне или окружение shell | пусто (CORS выключен) | Origin через запятую для прямых запросов к API в обход nginx; через nginx запросы same-origin, поэтому обычно не нужна |
| `COOKIE_SECURE` | `.env` в корне или окружение shell | `false` | `true` — добавить cookie сессии флаг `Secure` (включайте только при работе через HTTPS, иначе браузер не отправит cookie по HTTP) |
| `VITE_API_BASE_URL` | build-arg в `compose.yaml` | `/api` | База API, зашиваемая в сборку фронтенда; `/api` — same-origin через nginx |

Фиксированные env backend в `compose.yaml`: `NODE_ENV=production`, `PORT=3000`, `DATABASE_PATH=/data/tasks.sqlite`. Переменные `CORS_ORIGINS` и `COOKIE_SECURE` пробрасываются из корневого `.env` (см. `.env.example`).

## Данные, резервные копии и обновление

- База с пользователями, сессиями и задачами лежит в named volume **`todoai-data`**, примонтированном в `/data` контейнера `backend`. Том переживает `docker compose restart`, `docker compose down` и `docker compose up --build` — после перезапуска можно войти с прежним логином и паролем и увидеть свои задачи.
- `docker compose down -v` (или `docker volume rm todoai-data` после `down`) удаляет том вместе с задачами.
- Локальный `backend/data/tasks.sqlite` при Docker-запуске не используется — у контейнера своя БД в томе.
- **Резервная копия** (backend остановлен, чтобы файл SQLite и WAL были согласованы):

  ```bash
  mkdir -p backups
  docker compose stop backend
  docker run --rm -v todoai-data:/data:ro -v "$PWD/backups":/backup alpine \
    sh -c 'tar czf /backup/todoai-data-$(date +%F-%H%M).tar.gz -C /data .'
  docker compose start backend
  ```

- **Восстановление**:

  ```bash
  ls backups/   # выбрать архив, например backups/todoai-data-2026-12-14-1218.tar.gz
  docker compose stop backend
  docker run --rm -v todoai-data:/data -v "$PWD/backups":/backup alpine \
    sh -c 'rm -rf /data/* && tar xzf /backup/<архив>.tar.gz -C /data && chown -R 1000:1000 /data'
  docker compose start backend
  ```

- **Обновление приложения**: `git pull && docker compose up --build -d`. Том с данными не затрагивается.

## Безопасность и эксплуатация

- Backend работает от непривилегированного пользователя `node` (uid 1000); наружу опубликован только nginx. Пароли хранятся как `scrypt`-хеши, сессии — в HttpOnly-cookie `todoai_session` (SameSite=Lax).
- Для публичного доступа обязательно HTTPS и `COOKIE_SECURE=true`; rate limiting и восстановления пароля в MVP нет — не выставляйте стек в интернет без дополнительной защиты.
- В контейнерах нет HTTPS-сертификатов: для публичного доступа ставьте приложение за reverse proxy/TLS-терминатор (Caddy, Traefik, внешний nginx) или балансировщик облака. В приложении пока нет аутентификации, а список общий — не выставляйте порт в интернет без защиты.
- Один экземпляр backend: SQLite на локальном томе не предназначен для горизонтального масштабирования и нескольких реплик.
- Автоматические бэкапы не настроены — используйте команды выше или cron на хосте.

## Проверено

Стек собран и проверён на Docker 29.6.1 / Compose v5.3.1:

- `docker compose build` и `docker compose up -d --wait` — оба сервиса `healthy`.
- `GET /` и `GET /app` отдают SPA-оболочку с `Cache-Control: no-cache`, `/assets/*.js` — с `immutable` и gzip; security-заголовки присутствуют; `/healthz` возвращает `ok`; `/healthz` и `/api/health` доступны через nginx.
- Аутентификация через nginx: регистрация (201 + `Set-Cookie: todoai_session` с `HttpOnly; SameSite=Lax; Max-Age=2592000`), `/api/auth/me`, выход (204, старая cookie после него получает 401), вход, 401 без cookie и с неверным паролем, 409 на занятый логин, 400 на несовпадение паролей; задачи без входа возвращают 401. Второй пользователь получает пустой список и 404 при попытке изменить чужую задачу. Порт 3000 на хосте закрыт.
- Через `http://localhost:8080/api/tasks` с cookie: создание (201, пробелы обрезаны), отметка (PATCH 200), список, валидация (400 с русским сообщением), удаление (204 / повторно 404).
- Полный сценарий в браузере (Chrome) проверен на dev-стенде: лендинг → CTA «Начать список» → `/app` → регистрация (валидация, несовпадение паролей, глазок показывает и скрывает пароль в обоих полях) → добавление и отметка задач → обновление страницы (сессия, данные и статусы на месте) → выход → неверный пароль → вход → задачи на месте → второй пользователь в отдельном контексте не видит чужие задачи; мобильные 390 и 320 px без горизонтального скролла.
- `docker compose restart` и `docker compose down` + `docker compose up -d --wait`: пользователь, сессия и задачи в томе `todoai-data` сохраняются, повторный вход работает.
- `docker compose exec backend id` — `uid=1000(node)`; файлы БД в `/data` принадлежат `node`.
- Резервное копирование и восстановление по командам из раздела выше проверены: после удаления всех задач и восстановления архива обе задачи вернулись в список, владелец файлов в `/data` — `node` (uid 1000).
- `APP_PORT=8091 docker compose config` подставляет порт `8091`; `CORS_ORIGINS` и `COOKIE_SECURE` пробрасываются в backend.

- Интеграция с AiDreamsStudioDevops: шаблоны `nginx/http` и `nginx/https` отрендерены с `TODOAI_DOMAIN=todoai.aidreamsstudio.ru` и проходят `nginx -t`; временный общий nginx с самоподписанным сертификатом по цепочке «общий nginx → todoai:80 (frontend TODOAI) → backend:3000» отдаёт `/` и `/app` (200), `/api/health` (200), `/api/tasks` без cookie (401), редирект HTTP → HTTPS (301) и ассеты с `immutable`-кэшем и gzip; запросы с неизвестным Host отбиваются (444).

## Устранение неполадок

| Симптом | Что проверить |
| --- | --- |
| `Bind for 0.0.0.0:8080 failed: port is already allocated` | Занят порт на хосте: задайте `APP_PORT=8090` в `.env` или `APP_PORT=8090 docker compose up -d` |
| `frontend` не стартует / `502 Bad Gateway` на `/api` | `docker compose ps` и `docker compose logs backend frontend`; `frontend` ждёт healthcheck backend, но при падении backend смотрите его логи |
| После изменений кода старая версия | Пересоберите: `docker compose up --build -d` |
| Задачи пропали после очистки | Был выполнен `docker compose down -v` или удалён том `todoai-data`; восстановите из резервной копии |
| Нужно поменять только порт внутри контейнера или upstream API | Отредактируйте `frontend/nginx/default.conf` (upstream `todoai-backend:3000`) и пересоберите frontend; для смены внешнего порта достаточно `APP_PORT` |

## Связанные файлы

- `compose.yaml`, `compose.aidreams.yaml`, `.env.example` — в корне репозитория.
- `backend/Dockerfile`, `backend/.dockerignore`.
- `frontend/Dockerfile`, `frontend/.dockerignore`, `frontend/nginx/default.conf`.
- Решения и альтернативы — в [decisions.md](./decisions.md), решение D15.
