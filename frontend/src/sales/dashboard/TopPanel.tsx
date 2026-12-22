import { formatMoney } from '@/shared/format';
import { StageBar } from '../deals/StageBar';
import type { Dashboard } from './api';
import { countDeals, RevenueChart } from './Charts';
import styles from './TopPanel.module.css';

/** The dark panel with the main figures. */
export function TopPanel({ open_deals, won }: Pick<Dashboard, 'open_deals' | 'won'>) {
  return (
    <section className={styles.panel} aria-label="Summary">
      <div>
        <h2 className={styles.label}>Expected revenue from open deals</h2>
        <p className={`mono ${styles.big}`} data-testid="expected">
          {formatMoney(open_deals.expected_revenue)}
        </p>
        <p className={styles.label} data-testid="open">
          From <strong className="mono">{formatMoney(open_deals.value)}</strong> open across{' '}
          {countDeals(open_deals.count)}
        </p>
        <div className={styles.stages}>
          <StageBar stages={open_deals.stages} isNarrow />
        </div>
        <dl className={styles.tiles}>
          <div>
            <dt>Won this month</dt>
            <dd className="mono" data-testid="won-month">
              {formatMoney(won.this_month)}
            </dd>
          </div>
          <div>
            <dt>Won, last 12 months</dt>
            <dd className="mono" data-testid="won-year">
              {formatMoney(won.last_12_months)}
            </dd>
          </div>
        </dl>
      </div>
      <div className={styles.chart}>
        <div className={styles.head}>
          <h2>Revenue won by month</h2>
          <span>USD, last 12 months</span>
        </div>
        <RevenueChart months={won.months} />
      </div>
    </section>
  );
}
