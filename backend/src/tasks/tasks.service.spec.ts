import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { Task } from './task.model.js';
import type { TasksRepository } from './tasks.repository.js';
import { TasksService } from './tasks.service.js';

const userId = 'user-1';

const task: Task = {
  id: '9f1c2c6e-6a1e-4d1e-9d0a-5b8f4f2f7a11',
  title: 'Позвонить в сервис',
  completed: false,
  createdAt: '2026-12-14T11:22:33.456Z',
  updatedAt: '2026-12-14T11:22:33.456Z',
};

function createRepositoryMock() {
  return {
    findAll: vi.fn<(userId: string) => Task[]>(),
    create: vi.fn<(userId: string, title: string) => Task>(),
    setCompleted:
      vi.fn<(userId: string, id: string, completed: boolean) => Task | undefined>(),
    delete: vi.fn<(userId: string, id: string) => boolean>(),
  };
}

describe('TasksService', () => {
  it('возвращает задачи только текущего пользователя', () => {
    const repository = createRepositoryMock();
    repository.findAll.mockReturnValue([task]);
    const service = new TasksService(repository as unknown as TasksRepository);

    expect(service.findAll(userId)).toEqual([task]);
    expect(repository.findAll).toHaveBeenCalledWith(userId);
  });

  it('создаёт задачу для текущего пользователя', () => {
    const repository = createRepositoryMock();
    repository.create.mockReturnValue(task);
    const service = new TasksService(repository as unknown as TasksRepository);

    expect(service.create(userId, { title: task.title })).toEqual(task);
    expect(repository.create).toHaveBeenCalledWith(userId, task.title);
  });

  it('обновляет статус выполнения своей задачи', () => {
    const updated = { ...task, completed: true };
    const repository = createRepositoryMock();
    repository.setCompleted.mockReturnValue(updated);
    const service = new TasksService(repository as unknown as TasksRepository);

    expect(service.update(userId, task.id, { completed: true })).toEqual(updated);
    expect(repository.setCompleted).toHaveBeenCalledWith(
      userId,
      task.id,
      true,
    );
  });

  it('бросает NotFoundException, если задачи для обновления нет', () => {
    const repository = createRepositoryMock();
    repository.setCompleted.mockReturnValue(undefined);
    const service = new TasksService(repository as unknown as TasksRepository);

    expect(() =>
      service.update(userId, task.id, { completed: true }),
    ).toThrow(NotFoundException);
  });

  it('удаляет существующую задачу пользователя', () => {
    const repository = createRepositoryMock();
    repository.delete.mockReturnValue(true);
    const service = new TasksService(repository as unknown as TasksRepository);

    expect(() => service.remove(userId, task.id)).not.toThrow();
    expect(repository.delete).toHaveBeenCalledWith(userId, task.id);
  });

  it('бросает NotFoundException при удалении чужой или несуществующей задачи', () => {
    const repository = createRepositoryMock();
    repository.delete.mockReturnValue(false);
    const service = new TasksService(repository as unknown as TasksRepository);

    expect(() => service.remove(userId, task.id)).toThrow('Задача не найдена');
  });
});
