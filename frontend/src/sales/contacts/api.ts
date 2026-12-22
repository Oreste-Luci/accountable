import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { api, queryString } from '@/shared/api';
import type { Page } from '@/shared/ui/DataTable';
import type { TableParams } from '@/shared/ui/useTableParams';
import type { DealSummary } from '../deals/api';

export type ContactStatus = 'lead' | 'qualified' | 'customer';

export interface ContactSummary {
  id: number;
  name: string;
  job_title: string | null;
  status: ContactStatus;
}

export interface ContactRow extends ContactSummary {
  email: string | null;
  phone: string | null;
  organization_id: number;
  organization_name: string;
}

export interface Contact extends ContactRow {
  deals: DealSummary[];
}

export interface ContactOption {
  id: number;
  name: string;
  organization_id: number;
  organization_name: string;
}

/** What the backend takes when a contact is saved. */
export interface ContactInput {
  name: string;
  organization_id: number;
  email: string;
  phone: string;
  job_title: string;
  status: ContactStatus;
}

export function useContacts(params: TableParams & { status?: ContactStatus }) {
  return useQuery({
    queryKey: ['contacts', 'list', params],
    queryFn: () => api.get<Page<ContactRow>>(`/contacts${queryString({ ...params })}`),
    placeholderData: keepPreviousData,
  });
}

export function useContact(id: number | string) {
  return useQuery({
    queryKey: ['contacts', Number(id)],
    queryFn: () => api.get<Contact>(`/contacts/${id}`),
  });
}

/** Contacts for a picker, from one organization or from all of them. */
export function findContacts(text: string, organizationId?: number): Promise<ContactOption[]> {
  return api.get(`/contacts/options${queryString({ q: text, organization_id: organizationId })}`);
}

export function useSaveContact(id?: number) {
  return useMutation({
    mutationFn: (input: ContactInput) =>
      id === undefined
        ? api.post<Contact>('/contacts', input)
        : api.put<Contact>(`/contacts/${id}`, input),
  });
}
