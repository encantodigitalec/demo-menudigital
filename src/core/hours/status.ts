import type { Hours } from '../../types/menu.ts';

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));

export function openingStatus(hours: Hours | undefined, timeZone: string) {
  if (!hours) return undefined;
  const clock = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

  return (date: Date) => {
    const parts = clock.formatToParts(date);
    const day = weekdays.indexOf(parts.find(part => part.type === 'weekday')?.value ?? '');
    const now = Number(parts.find(part => part.type === 'hour')?.value) * 60 + Number(parts.find(part => part.type === 'minute')?.value);

    const today = hours[day] ?? [];
    const yesterday = hours[(day + 6) % 7] ?? [];
    return today.some(interval => {
      const start = minutes(interval.start);
      const end = minutes(interval.end);
      return now >= start && (end < start || now < end);
    }) || yesterday.some(interval => {
      const start = minutes(interval.start);
      const end = minutes(interval.end);
      return end < start && now < end;
    });
  };
}
