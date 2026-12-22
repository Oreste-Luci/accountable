import { addDays, parseDate } from '@/shared/format';

const GROUPS = ['Overdue', 'Today', 'Tomorrow', 'This week', 'Next week', 'Later'] as const;

export type FollowUpGroup = (typeof GROUPS)[number];

/** Which group a follow-up goes in. Weeks run from Monday to Sunday. */
export function groupOf(due: string, today: string): FollowUpGroup {
  if (due < today) return 'Overdue';
  if (due === today) return 'Today';
  if (due === addDays(today, 1)) return 'Tomorrow';
  const daysSinceMonday = (parseDate(today).getDay() + 6) % 7;
  const sunday = addDays(today, 6 - daysSinceMonday);
  if (due <= sunday) return 'This week';
  if (due <= addDays(sunday, 7)) return 'Next week';
  return 'Later';
}

/** Puts follow-ups in their groups, earliest first, leaving out empty groups. */
export function groupFollowUps<Item extends { id: number; follow_up_date: string | null }>(
  items: Item[],
  today: string,
): { name: FollowUpGroup; items: Item[] }[] {
  const sorted = items
    .filter((item) => item.follow_up_date !== null)
    .sort((a, b) => a.follow_up_date!.localeCompare(b.follow_up_date!) || a.id - b.id);
  return GROUPS.map((name) => ({
    name,
    items: sorted.filter((item) => groupOf(item.follow_up_date!, today) === name),
  })).filter((group) => group.items.length > 0);
}
