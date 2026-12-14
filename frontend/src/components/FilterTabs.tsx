export type TaskFilter = 'all' | 'active' | 'completed';

interface FilterTabsProps {
  value: TaskFilter;
  counts: Record<TaskFilter, number>;
  onChange: (filter: TaskFilter) => void;
  disabled?: boolean;
}

const FILTERS: ReadonlyArray<{ value: TaskFilter; label: string }> = [
  { value: 'all', label: 'Все' },
  { value: 'active', label: 'В работе' },
  { value: 'completed', label: 'Готово' },
];

export function FilterTabs({
  value,
  counts,
  onChange,
  disabled = false,
}: FilterTabsProps) {
  return (
    <div className="filters" role="group" aria-label="Фильтр задач">
      {FILTERS.map((filter) => {
        const isActive = filter.value === value;
        return (
          <button
            key={filter.value}
            type="button"
            className={`filter-tab${isActive ? ' is-active' : ''}`}
            aria-pressed={isActive}
            onClick={() => onChange(filter.value)}
            disabled={disabled}
          >
            <span>{filter.label}</span>
            <span className="filter-count">{counts[filter.value]}</span>
          </button>
        );
      })}
    </div>
  );
}
