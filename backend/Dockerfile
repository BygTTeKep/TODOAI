# syntax=docker/dockerfile:1

# --- Production-зависимости ---------------------------------------------------
# Ставим только runtime-пакеты; devDependencies в финальный образ не попадают.
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

# --- Сборка TypeScript --------------------------------------------------------
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --include=dev --no-audit --no-fund
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build

# --- Runtime ------------------------------------------------------------------
FROM node:24-alpine AS runtime

ENV NODE_ENV=production \
    PORT=3000 \
    DATABASE_PATH=/data/tasks.sqlite

WORKDIR /app

COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
# package.json нужен Node для определения "type": "module" в dist/*.js.
COPY --chown=node:node package.json ./

RUN mkdir -p /data && chown node:node /data

USER node
EXPOSE 3000
VOLUME ["/data"]

HEALTHCHECK --interval=10s --timeout=5s --start-period=10s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"

LABEL org.opencontainers.image.title="todoai-backend" \
      org.opencontainers.image.description="API сервиса «Список задач» (NestJS + SQLite)"

CMD ["node", "dist/main.js"]
