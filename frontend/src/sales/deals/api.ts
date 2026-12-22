import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { api, queryString, saveErrorMessage } from '@/shared/api';
import type { Page } from '@/shared/ui/DataTable';
import { showProblem } from '@/shared/ui/Toaster';
import type { TableParams } from '@/shared/ui/useTableParams';
import type { Stage } from './stages';

export interface DealSummary {
  id: number;
  name: string;
  stage: Stage;
  value: number;
  close_date: string;
  is_late: boolean;
}

export interface Deal extends DealSummary {
  probability: number;
  expected_revenue: number;
  /** The date to put back if a won or lost deal is reopened. */
  expected_close_date: string | null;
  organization_id: number;
  organization_name: string;
  main_contact_id: number;
  main_contact_name: string;
}

export interface DealOption {
  id: number;
  name: string;
  organization_name: string;
}

/** What the backend takes when a deal is saved. */
export interface DealInput {
  name: string;
  organization_id: number;
  main_contact_id: number;
  stage: Stage;
  value: number;
  /** Sent only if it was typed. Otherwise it follows the stage. */
  probability?: number;
  /** Always sent for a new deal. For any other, only if it was typed. */
  close_date?: string;
}

export function useDeals(params: TableParams & { stage?: Stage }) {
  return useQuery({
    queryKey: ['deals', 'list', params],
    queryFn: () => api.get<Page<Deal>>(`/deals${queryString({ ...params })}`),
    placeholderData: keepPreviousData,
  });
}

export function useDeal(id: string) {
  return useQuery({
    queryKey: ['deals', Number(id)],
    queryFn: () => api.get<Deal>(`/deals/${id}`),
  });
}

/** Deals for a picker. */
export function findDeals(text: string): Promise<DealOption[]> {
  return api.get(`/deals/options${queryString({ q: text })}`);
}

export function useSaveDeal(id?: number) {
  return useMutation({
    mutationFn: (input: DealInput) =>
      id === undefined ? api.post<Deal>('/deals', input) : api.put<Deal>(`/deals/${id}`, input),
  });
}

/** Changes a deal's stage from its own page. It goes to the top of its new column. */
export function useChangeStage(id: number) {
  return useMutation({
    mutationFn: (stage: Stage) => api.post<Deal>(`/deals/${id}/move`, { stage }),
    onError: (error) => showProblem(saveErrorMessage(error)),
  });
}
