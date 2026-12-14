export function toLocalDateAttribute(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayLabels(date: Date): {
  dayAndMonth: string;
  weekday: string;
} {
  return {
    dayAndMonth: new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric',
      month: 'long',
    }).format(date),
    weekday: new Intl.DateTimeFormat('ru-RU', {
      weekday: 'long',
    }).format(date),
  };
}
