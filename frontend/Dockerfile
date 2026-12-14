# syntax=docker/dockerfile:1

# --- Сборка Vite --------------------------------------------------------------
FROM node:24-alpine AS build
WORKDIR /app

ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

COPY package.json package-lock.json .npmrc ./
RUN npm ci --include=dev --no-audit --no-fund

COPY tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts index.html ./
COPY public ./public
COPY src ./src
RUN npm run build

# --- Отдача статики и reverse proxy для /api ---------------------------------
FROM nginx:alpine AS runtime

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=10s --timeout=5s --start-period=5s --retries=5 \
  CMD wget -q -O /dev/null http://127.0.0.1/healthz || exit 1

LABEL org.opencontainers.image.title="todoai-frontend" \
      org.opencontainers.image.description="Лендинг и веб-интерфейс «Список задач» (Vite + Nginx)"

# Запуск через штатный entrypoint и CMD образа nginx.
