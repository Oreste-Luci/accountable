import { formatDate, formatMoney } from '@/shared/format';
import { RelatedList } from '@/shared/ui/RelatedList';
import type { DealSummary } from './api';
import { LateBadge, StageBadge } from './StageBadge';

/** The short list of deals on an organization's or a contact's page. */
export function DealList({ deals }: { deals: DealSummary[] }) {
  return (
    <RelatedList
      empty="No deals yet."
      items={deals.map((deal) => ({
        to: `/deals/${deal.id}`,
        name: deal.name,
        detail: (
          <>
            <span className="mono">{formatMoney(deal.value)}</span> · {formatDate(deal.close_date)}
          </>
        ),
        aside: (
          <>
            {deal.is_late && <LateBadge />}
            <StageBadge stage={deal.stage} />
          </>
        ),
      }))}
    />
  );
}
