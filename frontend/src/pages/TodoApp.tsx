import { useCallback, useMemo, useState } from 'react';
import { AddTaskForm } from '../components/AddTaskForm';
import { ErrorToast } from '../components/ErrorToast';
import { FilterTabs, type TaskFilter } from '../components/FilterTabs';
import type { AuthUser } from '../api/auth';
import { CheckIcon, LogoutIcon } from '../components/Icons';
import { ProgressSummary } from '../components/ProgressSummary';
import { TaskList } from '../components/TaskList';
import { useTasks, type AddTaskResult } from '../hooks/useTasks';
import { getTodayLabels, toLocalDateAttribute } from '../utils/date';

interface TodoAppProps {
  user: AuthUser;
  onLogout: () => void | Promise<void>;
  onUnauthorized?: () => void;
}

function TodoApp({ user, onLogout, onUnauthorized }: TodoAppProps) {
  const {
    tasks,
    status,
    loadError,
    actionError,
    pendingIds,
    reload,
    addTask,
    toggleTask,
    deleteTask,
    dismissActionError,
  } = useTasks({ onUnauthorized });
  const [filter, setFilter] = useState<TaskFilter>('all');

  const counts = useMemo(() => {
    const completed = tasks.reduce(
      (count, task) => count + (task.completed ? 1 : 0),
      0,
    );
    return {
      all: tasks.length,
      active: tasks.length - completed,
      completed,
    };
  }, [tasks]);

  const visibleTasks = useMemo(() => {
    if (filter === 'active') {
      return tasks.filter((task) => !task.completed);
    }
    if (filter === 'completed') {
      return tasks.filter((task) => task.completed);
    }
    return tasks;
  }, [filter, tasks]);

  const handleAdd = useCallback(
    async (title: string): Promise<AddTaskResult> => {
      const result = await addTask(title);
      if (result.ok) {
        setFilter('all');
      }
      return result;
    },
    [addTask],
  );

  const handleResetFilter = useCallback(() => {
    setFilter('all');
  }, []);

  const today = new Date();
  const { dayAndMonth, weekday } = getTodayLabels(today);

  return (
    <div className="app">
      <div className="backdrop" aria-hidden="true">
        <span className="backdrop-shape backdrop-shape-green" />
        <span className="backdrop-shape backdrop-shape-peach" />
        <span className="backdrop-grid" />
      </div>

      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <CheckIcon />
          </span>
          <span className="brand-name">Список задач</span>
        </div>
        <div className="topbar-actions">
          <time className="today" dateTime={toLocalDateAttribute(today)}>
            {dayAndMonth}
            <span className="today-weekday"> · {weekday}</span>
          </time>
          <div className="user-menu">
            <span className="user-avatar" aria-hidden="true">
              {user.login.charAt(0).toLocaleUpperCase('ru-RU')}
            </span>
            <span className="user-login" title={user.login}>
              {user.login}
            </span>
            <button
              type="button"
              className="logout-button"
              onClick={() => {
                void onLogout();
              }}
              aria-label="Выйти из аккаунта"
              title="Выйти из аккаунта"
            >
              <LogoutIcon />
              <span className="logout-label">Выйти</span>
            </button>
          </div>
        </div>
      </header>

      <main className="main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-line" aria-hidden="true" />
              Личный планировщик
            </p>
            <h1 id="hero-title" className="hero-title">
              Спокойно.
              <br />
              <em>
                По списку.
                <svg
                  className="title-scribble"
                  viewBox="0 0 240 14"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 9.5C42 3 80 3.5 116 7.5c34 3.8 75 2.6 120-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </em>
            </h1>
          </div>
          <div className="hero-aside">
            <p className="hero-lead">
              Записывайте дела, отмечайте выполненное и возвращайтесь, когда
              удобно. Список всё помнит.
            </p>
            <p className="hero-steps" aria-hidden="true">
              <span>записать</span>
              <span>сделать</span>
              <span>вычеркнуть</span>
            </p>
          </div>
        </section>

        <section className="planner" aria-label="Мой список задач">
          <AddTaskForm onAdd={handleAdd} disabled={status !== 'ready'} />

          <div className="toolbar">
            <FilterTabs
              value={filter}
              counts={counts}
              onChange={setFilter}
              disabled={status !== 'ready'}
            />
            <ProgressSummary total={counts.all} completed={counts.completed} />
          </div>

          <TaskList
            status={status}
            loadError={loadError}
            tasks={visibleTasks}
            totalTasks={counts.all}
            filter={filter}
            pendingIds={pendingIds}
            onToggle={toggleTask}
            onDelete={deleteTask}
            onRetry={reload}
            onResetFilter={handleResetFilter}
          />
        </section>

        <footer className="page-footer">
          <p className="page-footer-note">
            <span className="footer-dot" aria-hidden="true" />
            Задачи сохраняются на сервере — обновите страницу, и список останется
            на месте.
          </p>
          <p className="page-footer-hint">
            <kbd>Enter</kbd>
            <span>добавить задачу</span>
          </p>
        </footer>
      </main>

      {actionError && (
        <ErrorToast message={actionError} onDismiss={dismissActionError} />
      )}
    </div>
  );
}

export default TodoApp;
