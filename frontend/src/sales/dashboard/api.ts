import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api';
import type { LoggedActivity, TimelineEntry } from '../activities/api';
import type { Stage } from '../deals/stages';

export interface StageValue {
  stage: Stage;
  value: number;
}

/** What was won in one month. */
export interface Month {
  /** The first day of the month. */
  month: string;
  revenue: number;
  deals: number;
}

export interface FunnelStage extends StageValue {
  count: number;
}

export interface Dashboard {
  open_deals: { count: number; value: number; expected_revenue: number; stages: StageValue[] };
  won: { this_month: number; last_12_months: number; months: Month[] };
  funnel: FunnelStage[];
  follow_ups: { due: LoggedActivity[]; last_day: string; later: number };
  recent: TimelineEntry[];
}

export function useDashboard() {
  return useQuery({ queryKey: ['dashboard'], queryFn: () => api.get<Dashboard>('/dashboard') });
}
