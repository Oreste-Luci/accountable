import type { Blocker } from '@/shared/api';

/** The page of a record that's in the way of a delete. */
export function linkToBlocker({ type, id }: Blocker): string {
  return type === 'contact' ? `/contacts/${id}` : `/deals/${id}`;
}
