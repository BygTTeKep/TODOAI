interface ProgressSummaryProps {
  total: number;
  completed: number;
}

export function ProgressSummary({ total, completed }: ProgressSummaryProps) {
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  let label = `Выполнено ${completed} из ${total}`;
  if (total === 0) {
    label = 'Пока пусто';
  } else if (completed === total) {
    label = `Всё готово — ${completed} из ${total}`;
  }

  return (
    <div className="progress">
      <div className="progress-head">
        <span className="progress-label">{label}</span>
        <span className="progress-percent">{percent}%</span>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label="Прогресс выполнения задач"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${label}, ${percent}%`}
      >
        <span className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
