import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import type { AuthUser, AuthUserWithPassword } from './auth.types.js';

interface UserRow {
  id: string;
  login: string;
  password_hash: string;
}

@Injectable()
export class AuthRepository {
  constructor(private readonly database: DatabaseService) {}

  findUserByNormalizedLogin(loginNormalized: string): AuthUserWithPassword | undefined {
    const row = this.database.db
      .prepare(
        `SELECT id, login, password_hash
         FROM users
         WHERE login_normalized = ?`,
      )
      .get(loginNormalized) as unknown as UserRow | undefined;

    if (!row) {
      return undefined;
    }

    return {
      id: row.id,
      login: row.login,
      passwordHash: row.password_hash,
    };
  }

  createUser(
    login: string,
    loginNormalized: string,
    passwordHash: string,
  ): AuthUser {
    const id = randomUUID();
    const createdAt = new Date().toISOString();

    this.database.db
      .prepare(
        `INSERT INTO users (id, login, login_normalized, password_hash, created_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(id, login, loginNormalized, passwordHash, createdAt);

    return { id, login };
  }

  createSession(userId: string, tokenHash: string, expiresAt: string): void {
    const createdAt = new Date().toISOString();
    this.database.db
      .prepare(
        `INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
         VALUES (?, ?, ?, ?)`,
      )
      .run(tokenHash, userId, expiresAt, createdAt);
  }

  findUserBySession(tokenHash: string, nowIso: string): AuthUser | undefined {
    const row = this.database.db
      .prepare(
        `SELECT users.id, users.login
         FROM sessions
         JOIN users ON users.id = sessions.user_id
         WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
      )
      .get(tokenHash, nowIso) as unknown as AuthUser | undefined;

    return row ? { id: row.id, login: row.login } : undefined;
  }

  deleteSession(tokenHash: string): void {
    this.database.db
      .prepare('DELETE FROM sessions WHERE token_hash = ?')
      .run(tokenHash);
  }

  deleteExpiredSessions(nowIso: string): void {
    this.database.db
      .prepare('DELETE FROM sessions WHERE expires_at <= ?')
      .run(nowIso);
  }

  /** Передаёт первому зарегистрированному пользователю задачи из БД до появления аккаунтов. */
  claimOrphanTasks(userId: string): number {
    const result = this.database.db
      .prepare('UPDATE tasks SET user_id = ? WHERE user_id IS NULL')
      .run(userId);
    return Number(result.changes);
  }
}
