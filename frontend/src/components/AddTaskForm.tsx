import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import type { AddTaskResult } from '../hooks/useTasks';
import { PlusIcon } from './Icons';

export const TASK_TITLE_MAX_LENGTH = 200;

interface AddTaskFormProps {
  onAdd: (title: string) => Promise<AddTaskResult>;
  disabled?: boolean;
}

export function AddTaskForm({ onAdd, disabled = false }: AddTaskFormProps) {
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const focusAfterSubmitRef = useRef(false);

  useEffect(() => {
    if (!isSubmitting && focusAfterSubmitRef.current) {
      focusAfterSubmitRef.current = false;
      inputRef.current?.focus();
    }
  }, [isSubmitting]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setTitle(event.target.value);
    if (error) {
      setError(null);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disabled || isSubmitting) {
      return;
    }

    const normalizedTitle = title.trim();
    if (!normalizedTitle) {
      setError('Введите задачу — хотя бы пару слов.');
      inputRef.current?.focus();
      return;
    }
    if (normalizedTitle.length > TASK_TITLE_MAX_LENGTH) {
      setError(`Слишком длинная задача: максимум ${TASK_TITLE_MAX_LENGTH} символов.`);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const result = await onAdd(normalizedTitle);
      if (result.ok) {
        setTitle('');
        focusAfterSubmitRef.current = true;
      } else {
        setError(result.error);
      }
    } catch {
      setError('Не удалось добавить задачу. Попробуйте ещё раз.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isNearLimit = title.length >= TASK_TITLE_MAX_LENGTH - 20;
  const describedBy = error
    ? 'new-task-error new-task-counter'
    : 'new-task-counter';

  return (
    <form
      className={`composer${error ? ' has-error' : ''}`}
      onSubmit={handleSubmit}
      noValidate
      aria-label="Добавление задачи"
    >
      <div className="composer-row">
        <div className="composer-field">
          <label className="sr-only" htmlFor="new-task">
            Новая задача
          </label>
          <input
            ref={inputRef}
            id="new-task"
            className="composer-input"
            type="text"
            name="title"
            placeholder="Что нужно сделать?"
            value={title}
            onChange={handleChange}
            maxLength={TASK_TITLE_MAX_LENGTH}
            autoComplete="off"
            enterKeyHint="done"
            disabled={disabled || isSubmitting}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
          />
          <span
            id="new-task-counter"
            className={`composer-counter${isNearLimit ? ' is-near-limit' : ''}`}
          >
            {title.length}/{TASK_TITLE_MAX_LENGTH}
          </span>
        </div>
        <button
          type="submit"
          className="add-button"
          disabled={disabled || isSubmitting}
        >
          {isSubmitting ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Добавляем…
            </>
          ) : (
            <>
              <PlusIcon className="add-button-icon" />
              Добавить
            </>
          )}
        </button>
      </div>
      {error && (
        <p id="new-task-error" className="composer-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
