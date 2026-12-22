import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { api, queryString } from '@/shared/api';
import type { Page } from '@/shared/ui/DataTable';
import type { TableParams } from '@/shared/ui/useTableParams';
import type { ContactSummary } from '../contacts/api';
import type { DealSummary } from '../deals/api';
import type { OrganizationValues } from './validation';

export interface OrganizationRow {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
}

export interface Organization extends OrganizationRow {
  contacts: ContactSummary[];
  deals: DealSummary[];
}

export function useOrganizations(params: TableParams) {
  return useQuery({
    queryKey: ['organizations', 'list', params],
    queryFn: () => api.get<Page<OrganizationRow>>(`/organizations${queryString({ ...params })}`),
    placeholderData: keepPreviousData,
  });
}

export function useOrganization(id: string) {
  return useQuery({
    queryKey: ['organizations', Number(id)],
    queryFn: () => api.get<Organization>(`/organizations/${id}`),
  });
}

export function useSaveOrganization(id?: number) {
  return useMutation({
    mutationFn: (values: OrganizationValues) =>
      id === undefined
        ? api.post<Organization>('/organizations', values)
        : api.put<Organization>(`/organizations/${id}`, values),
  });
}

export interface OrganizationOption {
  id: number;
  name: string;
}

/** Organizations for a picker. */
export function findOrganizations(text: string): Promise<OrganizationOption[]> {
  return api.get(`/organizations/options${queryString({ q: text })}`);
}
