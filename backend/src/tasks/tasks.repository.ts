import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import type { Task } from './task.model.js';

interface TaskRow {
  id: string;
  title: string;
  completed: number;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class TasksRepository {
  constructor(private readonly database: DatabaseService) {}

  private mapRow(row: TaskRow): Task {
    return {
      id: row.id,
      title: row.title,
      completed: row.completed === 1,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private findById(userId: string, id: string): Task | undefined {
    const row = this.database.db
      .prepare(
        `SELECT id, title, completed, created_at, updated_at
         FROM tasks
         WHERE id = ? AND user_id = ?`,
      )
      .get(id, userId) as unknown as TaskRow | undefined;

    return row ? this.mapRow(row) : undefined;
  }

  findAll(userId: string): Task[] {
    const rows = this.database.db
      .prepare(
        `SELECT id, title, completed, created_at, updated_at
         FROM tasks
         WHERE user_id = ?
         ORDER BY created_at DESC, rowid DESC`,
      )
      .all(userId) as unknown as TaskRow[];

    return rows.map((row) => this.mapRow(row));
  }

  create(userId: string, title: string): Task {
    const id = randomUUID();
    const now = new Date().toISOString();

    this.database.db
      .prepare(
        `INSERT INTO tasks (id, user_id, title, completed, created_at, updated_at)
         VALUES (?, ?, ?, 0, ?, ?)`,
      )
      .run(id, userId, title, now, now);

    return {
      id,
      title,
      completed: false,
      createdAt: now,
      updatedAt: now,
    };
  }

  setCompleted(
    userId: string,
    id: string,
    completed: boolean,
  ): Task | undefined {
    const now = new Date().toISOString();
    const result = this.database.db
      .prepare(
        `UPDATE tasks
         SET completed = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
      )
      .run(completed ? 1 : 0, now, id, userId);

    if (Number(result.changes) === 0) {
      return undefined;
    }

    return this.findById(userId, id);
  }

  delete(userId: string, id: string): boolean {
    const result = this.database.db
      .prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?')
      .run(id, userId);
    return Number(result.changes) > 0;
  }
}
