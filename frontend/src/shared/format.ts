const number = new Intl.NumberFormat('en-US');

/** 12500 becomes "USD 12,500". */
export function formatMoney(dollars: number): string {
  return `USD ${number.format(dollars)}`;
}

const compact = new Intl.NumberFormat('en-US', { notation: 'compact' });

/** 90000 becomes "90k", for a chart's axis. */
export function formatCompact(amount: number): string {
  return compact.format(amount).replace('K', 'k');
}

const MONTHS = Array.from({ length: 12 }, (_, month) =>
  new Intl.DateTimeFormat('en-US', { month: 'short' }).format(new Date(2026, month, 1)),
);

/**
 * Reads a date such as "2026-03-12" as that day on this computer's calendar.
 *
 * `new Date("2026-03-12")` would read it as midnight UTC, which is the day before in the
 * Americas. Every date from the backend has to come through here.
 */
export function parseDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** The opposite of parseDate: a day on this computer's calendar as "2026-03-12". */
export function toIsoDate(date: Date): string {
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function addDays(iso: string, days: number): string {
  const date = parseDate(iso);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

/** "12 Mar 2026". */
export function formatDate(iso: string): string {
  const date = parseDate(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** "12 Mar" this year, and "12 Mar 2027" in any other. */
export function formatShortDate(iso: string, today = todayIso()): string {
  const date = parseDate(iso);
  const year = date.getFullYear() === parseDate(today).getFullYear() ? '' : ` ${date.getFullYear()}`;
  return `${date.getDate()} ${MONTHS[date.getMonth()]}${year}`;
}

/** "Mar 2026", or only "Mar". */
export function formatMonth(iso: string, withYear = false): string {
  const date = parseDate(iso);
  return withYear ? `${MONTHS[date.getMonth()]} ${date.getFullYear()}` : MONTHS[date.getMonth()];
}

/** "Saturday 19 December 2026". */
export function formatLongDate(iso: string): string {
  const date = parseDate(iso);
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-US', options).format(date);
  return `${part({ weekday: 'long' })} ${date.getDate()} ${part({ month: 'long' })} ${date.getFullYear()}`;
}

/** Splits the backend's local date and time, such as "2026-03-12T14:05:00". */
export function splitDateTime(timestamp: string): { date: string; time: string } {
  const [date, time] = timestamp.split('T');
  return { date, time: time.slice(0, 5) };
}

/** "Today 14:05", "Yesterday 16:30" or "12 Mar 2026". */
export function formatWhen(timestamp: string, today = todayIso()): string {
  const { date, time } = splitDateTime(timestamp);
  if (date === today) return `Today ${time}`;
  if (date === addDays(today, -1)) return `Yesterday ${time}`;
  return formatDate(date);
}

/** "Today 14:05", "Yest. 16:30" or "12 Mar", for a narrow column. */
export function formatShortWhen(timestamp: string, today = todayIso()): string {
  const { date, time } = splitDateTime(timestamp);
  if (date === today) return `Today ${time}`;
  if (date === addDays(today, -1)) return `Yest. ${time}`;
  return formatShortDate(date, today);
}
