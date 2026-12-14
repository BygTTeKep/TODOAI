import type { Task } from '../api/tasks';
import { CheckIcon, TrashIcon } from './Icons';

interface TaskItemProps {
  task: Task;
  isPending: boolean;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export function TaskItem({
  task,
  isPending,
  onToggle,
  onDelete,
}: TaskItemProps) {
  const classNames = [
    'task-item',
    task.completed ? 'is-completed' : '',
    isPending ? 'is-pending' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <li className={classNames}>
      <label className="task-check">
        <input
          type="checkbox"
          checked={task.completed}
          disabled={isPending}
          onChange={() => onToggle(task.id)}
          aria-label={
            task.completed
              ? `Вернуть задачу «${task.title}» в работу`
              : `Отметить задачу «${task.title}» выполненной`
          }
        />
        <span className="task-check-visual" aria-hidden="true">
          <CheckIcon />
        </span>
      </label>
      <span className="task-title">{task.title}</span>
      <button
        type="button"
        className="task-delete"
        onClick={() => onDelete(task.id)}
        disabled={isPending}
        aria-label={`Удалить задачу «${task.title}»`}
        title="Удалить задачу"
      >
        <TrashIcon />
      </button>
    </li>
  );
}
