import { Injectable, NotFoundException } from '@nestjs/common';
import type { Task } from './task.model.js';
import { TasksRepository } from './tasks.repository.js';
import type { CreateTaskDto, UpdateTaskDto } from './tasks.schemas.js';

@Injectable()
export class TasksService {
  constructor(private readonly tasksRepository: TasksRepository) {}

  findAll(userId: string): Task[] {
    return this.tasksRepository.findAll(userId);
  }

  create(userId: string, dto: CreateTaskDto): Task {
    return this.tasksRepository.create(userId, dto.title);
  }

  update(userId: string, id: string, dto: UpdateTaskDto): Task {
    const task = this.tasksRepository.setCompleted(userId, id, dto.completed);
    if (!task) {
      throw new NotFoundException('Задача не найдена');
    }
    return task;
  }

  remove(userId: string, id: string): void {
    const deleted = this.tasksRepository.delete(userId, id);
    if (!deleted) {
      throw new NotFoundException('Задача не найдена');
    }
  }
}
