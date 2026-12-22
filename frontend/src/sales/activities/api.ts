import { useMutation, useQuery } from '@tanstack/react-query';
import { api, saveErrorMessage } from '@/shared/api';
import { showProblem } from '@/shared/ui/Toaster';
import type { Stage } from '../deals/stages';

export type LoggedKind = 'note' | 'call' | 'email';

/** The contact or deal an activity is for. */
export interface ActivityRecord {
  type: 'contact' | 'deal';
  id: number;
  name: string;
  organization_name: string;
}

interface ActivityBase {
  id: number;
  happened_at: string;
  record: ActivityRecord;
}

export interface LoggedActivity extends ActivityBase {
  kind: LoggedKind;
  description: string;
  follow_up_date: string | null;
  follow_up_done: boolean;
}

export interface StageChange extends ActivityBase {
  kind: 'stage_change';
  from_stage: Stage;
  to_stage: Stage;
}

/** Anything on a timeline. */
export type TimelineEntry = LoggedActivity | StageChange;

export interface ActivityInput {
  kind: LoggedKind;
  description: string;
  happened_at: string;
  follow_up_date: string | null;
}

export function useTimeline(section: 'contacts' | 'deals', id: number) {
  return useQuery({
    queryKey: [section, id, 'timeline'],
    queryFn: () => api.get<TimelineEntry[]>(`/${section}/${id}/timeline`),
  });
}

export function useSaveActivity(id?: number) {
  return useMutation({
    mutationFn: ({ record, ...input }: ActivityInput & { record: { type: string; id: number } }) =>
      id === undefined
        ? api.post<LoggedActivity>('/activities', { ...input, [`${record.type}_id`]: record.id })
        : api.put<LoggedActivity>(`/activities/${id}`, input),
  });
}

/** Marks a follow-up done, or not done after all. */
export function useFinishFollowUp(id: number) {
  return useMutation({
    mutationFn: (done: boolean) =>
      api.patch<LoggedActivity>(`/activities/${id}/follow-up`, { done }),
    onError: (error) => showProblem(saveErrorMessage(error)),
  });
}

export function useDeleteActivity(id: number) {
  return useMutation({ mutationFn: () => api.delete(`/activities/${id}`) });
}
