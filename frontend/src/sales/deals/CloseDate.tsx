import { formatDate } from '@/shared/format';
import styles from './CloseDate.module.css';
import { LateBadge } from './StageBadge';

interface Props {
  date: string;
  isLate: boolean;
  /** For a page that already shows the Late badge somewhere else. */
  hideBadge?: boolean;
}

/** A deal's close date, which stands out if the deal is late. */
export function CloseDate({ date, isLate, hideBadge }: Props) {
  return (
    <span className={isLate ? `${styles.date} ${styles.late}` : styles.date}>
      {isLate && !hideBadge && <LateBadge />}
      <span className="mono">{formatDate(date)}</span>
    </span>
  );
}
