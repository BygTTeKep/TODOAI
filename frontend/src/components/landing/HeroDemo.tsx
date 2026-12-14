import { useRef, useState, type FormEvent } from 'react';
import { CheckIcon, PlusIcon, TrashIcon } from '../Icons';

interface DemoTask {
  id: string;
  title: string;
  completed: boolean;
}

const INITIAL_DEMO_TASKS: DemoTask[] = [
  { id: 'demo-1', title: 'Позвонить в сервис', completed: false },
  { id: 'demo-2', title: 'Купить хлеб и молоко', completed: true },
  { id: 'demo-3', title: 'Записать идеи для проекта', completed: false },
];

const DEMO_TITLE_MAX_LENGTH = 200;

export function HeroDemo() {
  const [tasks, setTasks] = useState<DemoTask[]>(INITIAL_DEMO_TASKS);
  const [title, setTitle] = useState('');
  const nextIdRef = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);

  const total = tasks.length;
  const completed = tasks.reduce(
    (count, task) => count + (task.completed ? 1 : 0),
    0,
  );
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  const progressLabel =
    total === 0
      ? 'Пока пусто'
      : completed === total
        ? `Всё готово — ${completed} из ${total}`
        : `Сделано ${completed} из ${total}`;

  const handleAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedTitle = title.trim();
    if (!normalizedTitle) {
      inputRef.current?.focus();
      return;
    }

    const id = `demo-new-${nextIdRef.current}`;
    nextIdRef.current += 1;
    setTasks((current) => [
      { id, title: normalizedTitle, completed: false },
      ...current,
    ]);
    setTitle('');
    inputRef.current?.focus();
  };

  const toggleTask = (id: string) => {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    );
  };

  const removeTask = (id: string) => {
    setTasks((current) => current.filter((task) => task.id !== id));
  };

  const resetDemo = () => {
    setTasks(INITIAL_DEMO_TASKS);
    setTitle('');
    inputRef.current?.focus();
  };

  return (
    <div className="lp-demo-wrap">
      <div className="lp-demo-badge" aria-hidden="true">
        <CheckIcon />
        Демо без входа
      </div>

      <section className="lp-demo" aria-label="Живое демо списка задач">
        <div className="lp-demo-bar" aria-hidden="true">
          <span className="lp-demo-dots">
            <i />
            <i />
            <i />
          </span>
          <span className="lp-demo-url">список задач · демо</span>
          <span className="lp-demo-live">
            <i />
            живое демо
          </span>
        </div>

        <div className="lp-demo-body">
          <div className="lp-demo-head">
            <div>
              <p className="lp-demo-kicker">Сегодня</p>
              <p className="lp-demo-title">Мои дела</p>
            </div>
            <div className="lp-demo-score">
              <strong>{percent}%</strong>
              <span>готово</span>
            </div>
          </div>

          <form
            className="lp-demo-form"
            onSubmit={handleAdd}
            aria-label="Добавить задачу в демо"
          >
            <label className="sr-only" htmlFor="lp-demo-input">
              Новая задача в демо
            </label>
            <input
              ref={inputRef}
              id="lp-demo-input"
              className="lp-demo-input"
              type="text"
              placeholder="Что нужно сделать?"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={DEMO_TITLE_MAX_LENGTH}
              autoComplete="off"
            />
            <button
              type="submit"
              className="lp-demo-add"
              aria-label="Добавить задачу в демо"
              title="Добавить задачу"
            >
              <PlusIcon />
            </button>
          </form>

          {tasks.length === 0 ? (
            <div className="lp-demo-empty">
              <p>Демо-список пуст. Самое время добавить что-нибудь.</p>
              <button
                type="button"
                className="lp-demo-reset"
                onClick={resetDemo}
              >
                Вернуть примеры
              </button>
            </div>
          ) : (
            <ul className="lp-demo-list" aria-label="Задачи в демо">
              {tasks.map((task) => (
                <li
                  key={task.id}
                  className={`lp-demo-item${task.completed ? ' is-done' : ''}`}
                >
                  <label className="lp-demo-check">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => toggleTask(task.id)}
                      aria-label={
                        task.completed
                          ? `Вернуть «${task.title}» в демо`
                          : `Отметить «${task.title}» в демо`
                      }
                    />
                    <span className="lp-demo-check-visual" aria-hidden="true">
                      <CheckIcon />
                    </span>
                  </label>
                  <span className="lp-demo-task-title">{task.title}</span>
                  <button
                    type="button"
                    className="lp-demo-delete"
                    onClick={() => removeTask(task.id)}
                    aria-label={`Удалить «${task.title}» из демо`}
                    title="Удалить задачу"
                  >
                    <TrashIcon />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="lp-demo-progress">
            <div className="lp-demo-progress-head">
              <span>{progressLabel}</span>
              <strong>{percent}%</strong>
            </div>
            <div
              className="lp-demo-track"
              role="progressbar"
              aria-label="Прогресс в демо"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
            >
              <span style={{ width: `${percent}%` }} />
            </div>
          </div>
        </div>
      </section>

      <p className="lp-demo-hint">
        Это живое демо: отмечайте, добавляйте и удаляйте задачи. Они не
        сохранятся — настоящий личный список откроется по кнопке «Начать
        список» после регистрации.
      </p>
    </div>
  );
}
