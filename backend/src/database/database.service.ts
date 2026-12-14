import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Injectable, type OnModuleDestroy } from '@nestjs/common';

const DEFAULT_DATABASE_PATH = 'data/tasks.sqlite';

interface TableColumn {
  name: string;
}

export function resolveDatabasePath(rawPath = process.env.DATABASE_PATH): string {
  const candidate = rawPath?.trim() || DEFAULT_DATABASE_PATH;
  if (candidate === ':memory:') {
    return candidate;
  }
  return resolve(process.cwd(), candidate);
}

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  readonly db: DatabaseSync;
  private closed = false;

  constructor() {
    const databasePath = resolveDatabasePath();
    if (databasePath !== ':memory:') {
      mkdirSync(dirname(databasePath), { recursive: true });
    }

    this.db = new DatabaseSync(databasePath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA busy_timeout = 5000;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.migrate();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id               TEXT PRIMARY KEY,
        login            TEXT NOT NULL,
        login_normalized TEXT NOT NULL UNIQUE,
        password_hash    TEXT NOT NULL,
        created_at       TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS tasks (
        id         TEXT PRIMARY KEY,
        user_id    TEXT REFERENCES users(id) ON DELETE CASCADE,
        title      TEXT NOT NULL,
        completed  INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);

    // Миграция БД, созданной до появления аккаунтов: добавляем владельца задач.
    // Старые задачи без user_id увидит первый зарегистрированный пользователь.
    const columns = this.db
      .prepare('PRAGMA table_info(tasks)')
      .all() as unknown as TableColumn[];
    if (!columns.some((column) => column.name === 'user_id')) {
      this.db.exec(
        'ALTER TABLE tasks ADD COLUMN user_id TEXT REFERENCES users(id) ON DELETE CASCADE',
      );
    }

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_tasks_user_created
        ON tasks(user_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_sessions_user_id
        ON sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_expires_at
        ON sessions(expires_at);
    `);
  }

  onModuleDestroy(): void {
    if (!this.closed) {
      this.closed = true;
      this.db.close();
    }
  }
}
