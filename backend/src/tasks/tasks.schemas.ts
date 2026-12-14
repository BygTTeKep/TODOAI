import { z } from 'zod';

export const TASK_TITLE_MAX_LENGTH = 200;

export const createTaskSchema = z.strictObject(
  {
    title: z
      .string({ error: 'Название задачи должно быть строкой' })
      .trim()
      .min(1, { error: 'Название задачи не может быть пустым' })
      .max(TASK_TITLE_MAX_LENGTH, {
        error: `Название задачи должно быть не длиннее ${TASK_TITLE_MAX_LENGTH} символов`,
      }),
  },
  {
    error: (issue) =>
      issue.code === 'unrecognized_keys'
        ? `Лишние поля: ${issue.keys.join(', ')}`
        : 'Тело запроса должно быть JSON-объектом',
  },
);

export const updateTaskSchema = z.strictObject(
  {
    completed: z.boolean({
      error: 'Поле completed должно быть логическим значением (true или false)',
    }),
  },
  {
    error: (issue) =>
      issue.code === 'unrecognized_keys'
        ? `Лишние поля: ${issue.keys.join(', ')}`
        : 'Тело запроса должно быть JSON-объектом',
  },
);

export const taskIdSchema = z.uuid({ error: 'Некорректный идентификатор задачи' });

export type CreateTaskDto = z.infer<typeof createTaskSchema>;
export type UpdateTaskDto = z.infer<typeof updateTaskSchema>;
