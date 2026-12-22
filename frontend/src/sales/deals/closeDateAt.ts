import { todayIso } from '@/shared/format';
import type { Deal } from './api';
import { isOpen, type Stage } from './stages';

/** The close date the backend will give a deal at this stage, to show it before saving. */
export function closeDateAt(deal: Deal, stage: Stage, today = todayIso()): string {
  if (stage === deal.stage) return deal.close_date;
  if (!isOpen(stage)) return today;
  return deal.expected_close_date ?? deal.close_date;
}
