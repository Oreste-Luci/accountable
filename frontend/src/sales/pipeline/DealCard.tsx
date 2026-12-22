import { Calendar, Clock } from 'lucide-react';
import { memo } from 'react';
import { Link } from 'react-router';
import { formatMoney, formatShortDate } from '@/shared/format';
import type { Deal } from '../deals/api';
import { LateBadge } from '../deals/StageBadge';
import { stageDetails } from '../deals/stages';
import styles from './DealCard.module.css';

/** An open deal on the board. */
export const DealCard = memo(function DealCard({ deal }: { deal: Deal }) {
  const DateIcon = deal.is_late ? Clock : Calendar;
  return (
    <article className={styles.card}>
      <h3>
        <CardLink deal={deal} />
      </h3>
      <p className={styles.organization}>
        <span className={styles.initials} title={deal.main_contact_name}>
          {initials(deal.main_contact_name)}
        </span>
        {deal.organization_name}
      </p>
      <p className={`mono ${styles.value}`}>{formatMoney(deal.value)}</p>
      <p className={styles.probability}>
        <span className={styles.bar}>
          <span
            style={{
              width: `${deal.probability}%`,
              background: stageDetails(deal.stage).color,
            }}
          />
        </span>
        <span className="mono">{deal.probability}%</span>
      </p>
      <p className={styles.foot}>
        <span className={deal.is_late ? `${styles.date} ${styles.late}` : styles.date}>
          <DateIcon size={12} aria-hidden="true" />
          {formatShortDate(deal.close_date)}
        </span>
        {deal.is_late && <LateBadge />}
      </p>
    </article>
  );
});

/** A won or lost deal, in a short list. */
export const ClosedRow = memo(function ClosedRow({ deal }: { deal: Deal }) {
  return (
    <article className={styles.row}>
      <h3>
        <CardLink deal={deal} />
      </h3>
      <span className={`mono ${styles.amount}`}>{formatMoney(deal.value)}</span>
      <span className={styles.small}>{deal.organization_name}</span>
      <span className={styles.small}>{formatShortDate(deal.close_date)}</span>
    </article>
  );
});

/** The deal's name, as a link that covers the whole card. */
function CardLink({ deal }: { deal: Deal }) {
  return (
    // The browser would otherwise drag the link itself.
    <Link to={`/deals/${deal.id}`} draggable={false} className={styles.link}>
      {deal.name}
    </Link>
  );
}

function initials(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words.at(-1)!] : words;
  return letters.map((word) => [...word][0].toUpperCase()).join('');
}
