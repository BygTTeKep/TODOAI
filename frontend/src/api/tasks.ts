import { ApiError, getErrorMessage, request } from './http';

export { ApiError, getErrorMessage };

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export const tasksApi = {
  list: (signal?: AbortSignal): Promise<Task[]> =>
    request<Task[]>('/tasks', { signal }),

  create: (title: string): Promise<Task> =>
    request<Task>('/tasks', {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),

  setCompleted: (id: string, completed: boolean): Promise<Task> =>
    request<Task>(`/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ completed }),
    }),

  remove: (id: string): Promise<void> =>
    request<void>(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
