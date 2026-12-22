import { Badge, type Tone } from '@/shared/ui/Badge';
import type { ContactStatus } from './api';

export const STATUSES: readonly { value: ContactStatus; label: string; tone: Tone }[] = [
  { value: 'lead', label: 'Lead', tone: 'marigold' },
  { value: 'qualified', label: 'Qualified', tone: 'cerulean' },
  { value: 'customer', label: 'Customer', tone: 'sea-green' },
];

export function StatusBadge({ status }: { status: ContactStatus }) {
  const { tone, label } = STATUSES.find(({ value }) => value === status)!;
  return <Badge tone={tone}>{label}</Badge>;
}
