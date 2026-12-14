import type { Task } from '../api/tasks';
import type { TasksStatus } from '../hooks/useTasks';
import type { TaskFilter } from './FilterTabs';
import { AlertIcon, CheckIcon, RefreshIcon } from './Icons';
import { TaskItem } from './TaskItem';

interface TaskListProps {
  status: TasksStatus;
  loadError: string | null;
  tasks: Task[];
  totalTasks: number;
  filter: TaskFilter;
  pendingIds: ReadonlySet<string>;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onRetry: () => void;
  onResetFilter: () => void;
}

function EmptyArt() {
  return (
    <svg
      className="empty-art"
      viewBox="0 0 200 130"
      fill="none"
      role="img"
      aria-label="Лист со списком дел"
    >
      <circle cx="100" cy="65" r="52" fill="#f0e4cf" />
      <circle cx="100" cy="65" r="52" stroke="#1d2a24" strokeOpacity="0.08" />
      <circle cx="155" cy="30" r="9" fill="#e8b14a" />
      <circle cx="42" cy="94" r="5" fill="#dd5c36" />
      <path
        d="M35 108c12-9 23-9 35-2M146 102c8-5 16-5 24-1"
        stroke="#22543d"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="2 7"
      />
      <g transform="rotate(-4 100 65)">
        <rect
          x="68"
          y="26"
          width="64"
          height="78"
          rx="10"
          fill="#fffdf7"
          stroke="#1d2a24"
          strokeWidth="2.2"
        />
        <rect x="79" y="46" width="12" height="12" rx="4" stroke="#22543d" strokeWidth="2" />
        <path
          d="m82 52 3 3 5-6"
          stroke="#22543d"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="97" y="49" width="22" height="5" rx="2.5" fill="#1d2a24" opacity="0.72" />
        <rect x="79" y="68" width="12" height="12" rx="4" stroke="#22543d" strokeWidth="2" />
        <path
          d="m82 74 3 3 5-6"
          stroke="#22543d"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="97" y="71" width="16" height="5" rx="2.5" fill="#1d2a24" opacity="0.72" />
        <rect x="79" y="86" width="28" height="4" rx="2" fill="#1d2a24" opacity="0.16" />
      </g>
      <path
        d="M52 44v14M45 51h14"
        stroke="#dd5c36"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TaskListSkeleton() {
  return (
    <div
      className="task-skeleton"
      role="status"
      aria-label="Загружаем задачи"
      aria-busy="true"
    >
      {[0, 1, 2].map((row) => (
        <div className="skeleton-row" key={row} aria-hidden="true">
          <span className="skeleton-circle" />
          <span
            className="skeleton-line"
            style={{ width: `${row === 0 ? 62 : row === 1 ? 44 : 52}%` }}
          />
        </div>
      ))}
    </div>
  );
}

export function TaskList({
  status,
  loadError,
  tasks,
  totalTasks,
  filter,
  pendingIds,
  onToggle,
  onDelete,
  onRetry,
  onResetFilter,
}: TaskListProps) {
  if (status === 'loading') {
    return <TaskListSkeleton />;
  }

  if (status === 'error') {
    return (
      <div className="state-card state-error" role="alert">
        <span className="state-icon" aria-hidden="true">
          <AlertIcon />
        </span>
        <h2 className="state-title">Не удалось загрузить задачи</h2>
        <p className="state-text">
          {loadError ??
            'Проверьте подключение к интернету и попробуйте ещё раз.'}
        </p>
        <button type="button" className="secondary-button" onClick={onRetry}>
          <RefreshIcon />
          Попробовать снова
        </button>
      </div>
    );
  }

  if (totalTasks === 0) {
    return (
      <div className="state-card state-empty">
        <EmptyArt />
        <p className="state-kicker">На сегодня — тишина</p>
        <h2 className="state-title">Список пуст</h2>
        <p className="state-text">
          Добавьте первую задачу в поле выше — и она появится здесь.
        </p>
      </div>
    );
  }

  if (tasks.length === 0) {
    const copy =
      filter === 'active'
        ? {
            kicker: 'Отличная работа',
            title: 'В работе пусто',
            text: 'Все задачи выполнены. Можно выдохнуть и заварить чай.',
          }
        : {
            kicker: 'Ещё впереди',
            title: 'Пока ничего не выполнено',
            text: 'Отметьте задачу галочкой слева — и она появится в этой вкладке.',
          };

    return (
      <div className="state-card state-empty state-filter-empty">
        <span className="state-icon state-icon-soft" aria-hidden="true">
          <CheckIcon />
        </span>
        <p className="state-kicker">{copy.kicker}</p>
        <h2 className="state-title">{copy.title}</h2>
        <p className="state-text">{copy.text}</p>
        <button type="button" className="text-button" onClick={onResetFilter}>
          Показать все задачи
        </button>
      </div>
    );
  }

  return (
    <ul className="task-list" aria-label="Задачи">
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          isPending={pendingIds.has(task.id)}
          onToggle={onToggle}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
