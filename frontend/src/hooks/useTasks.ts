import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, getErrorMessage, tasksApi, type Task } from '../api/tasks';

export type TasksStatus = 'loading' | 'ready' | 'error';
export type AddTaskResult = { ok: true } | { ok: false; error: string };

export interface UseTasksOptions {
  onUnauthorized?: () => void;
}

export function useTasks(options: UseTasksOptions = {}) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [status, setStatus] = useState<TasksStatus>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(
    () => new Set<string>(),
  );
  const [isAdding, setIsAdding] = useState(false);

  const tasksRef = useRef<Task[]>(tasks);
  tasksRef.current = tasks;

  const pendingRef = useRef<Set<string>>(new Set<string>());
  const addingRef = useRef(false);
  const mountedRef = useRef(true);
  const loadRequestRef = useRef(0);
  const onUnauthorizedRef = useRef(options.onUnauthorized);
  onUnauthorizedRef.current = options.onUnauthorized;

  const syncPendingIds = useCallback(() => {
    setPendingIds(new Set(pendingRef.current));
  }, []);

  const reload = useCallback(async () => {
    const requestId = ++loadRequestRef.current;
    setStatus('loading');
    setLoadError(null);

    try {
      const loadedTasks = await tasksApi.list();
      if (!mountedRef.current || requestId !== loadRequestRef.current) {
        return;
      }
      setTasks(loadedTasks);
      setStatus('ready');
    } catch (error) {
      if (!mountedRef.current || requestId !== loadRequestRef.current) {
        return;
      }
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorizedRef.current?.();
        return;
      }
      setLoadError(getErrorMessage(error));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void reload();

    return () => {
      mountedRef.current = false;
      loadRequestRef.current += 1;
    };
  }, [reload]);

  const addTask = useCallback(async (title: string): Promise<AddTaskResult> => {
    if (addingRef.current) {
      return { ok: false, error: 'Задача уже добавляется, подождите секунду.' };
    }

    addingRef.current = true;
    setIsAdding(true);
    setActionError(null);

    try {
      const created = await tasksApi.create(title);
      if (!mountedRef.current) {
        return { ok: true };
      }
      setTasks((current) => [
        created,
        ...current.filter((task) => task.id !== created.id),
      ]);
      return { ok: true };
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorizedRef.current?.();
      }
      return { ok: false, error: getErrorMessage(error) };
    } finally {
      addingRef.current = false;
      if (mountedRef.current) {
        setIsAdding(false);
      }
    }
  }, []);

  const toggleTask = useCallback(
    async (id: string): Promise<void> => {
      if (pendingRef.current.has(id)) {
        return;
      }

      const snapshot = tasksRef.current.find((task) => task.id === id);
      if (!snapshot) {
        return;
      }

      const nextCompleted = !snapshot.completed;
      pendingRef.current.add(id);
      syncPendingIds();
      setActionError(null);
      setTasks((current) =>
        current.map((task) =>
          task.id === id ? { ...task, completed: nextCompleted } : task,
        ),
      );

      try {
        const updated = await tasksApi.setCompleted(id, nextCompleted);
        if (!mountedRef.current) {
          return;
        }
        setTasks((current) =>
          current.map((task) => (task.id === id ? updated : task)),
        );
      } catch (error) {
        if (!mountedRef.current) {
          return;
        }
        if (error instanceof ApiError && error.status === 401) {
          onUnauthorizedRef.current?.();
          return;
        }
        setTasks((current) =>
          current.map((task) =>
            task.id === id
              ? {
                  ...task,
                  completed: snapshot.completed,
                  updatedAt: snapshot.updatedAt,
                }
              : task,
          ),
        );
        setActionError(getErrorMessage(error));
      } finally {
        pendingRef.current.delete(id);
        if (mountedRef.current) {
          syncPendingIds();
        }
      }
    },
    [syncPendingIds],
  );

  const deleteTask = useCallback(
    async (id: string): Promise<void> => {
      if (pendingRef.current.has(id)) {
        return;
      }

      const index = tasksRef.current.findIndex((task) => task.id === id);
      if (index === -1) {
        return;
      }
      const removed = tasksRef.current[index];

      pendingRef.current.add(id);
      syncPendingIds();
      setActionError(null);
      setTasks((current) => current.filter((task) => task.id !== id));

      try {
        await tasksApi.remove(id);
      } catch (error) {
        if (!mountedRef.current) {
          return;
        }
        if (error instanceof ApiError && error.status === 401) {
          onUnauthorizedRef.current?.();
          return;
        }
        setTasks((current) => {
          if (current.some((task) => task.id === id)) {
            return current;
          }
          const restored = [...current];
          restored.splice(Math.min(index, restored.length), 0, removed);
          return restored;
        });
        setActionError(getErrorMessage(error));
      } finally {
        pendingRef.current.delete(id);
        if (mountedRef.current) {
          syncPendingIds();
        }
      }
    },
    [syncPendingIds],
  );

  const dismissActionError = useCallback(() => {
    setActionError(null);
  }, []);

  return {
    tasks,
    status,
    loadError,
    actionError,
    pendingIds,
    isAdding,
    reload,
    addTask,
    toggleTask,
    deleteTask,
    dismissActionError,
  };
}
