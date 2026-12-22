import { formatMoney } from '@/shared/format';
import { StageBar } from '../deals/StageBar';
import { isOpen } from '../deals/stages';
import type { Board } from './board';
import styles from './TotalsStrip.module.css';

export function TotalsStrip({ board }: { board: Board }) {
  const { count, late, value, expected_revenue } = board.open_deals;
  return (
    <section className={styles.strip} aria-label="Totals">
      <dl className={styles.figures}>
        <div>
          <dt>Open deals</dt>
          <dd className="mono">
            {count}
            {late > 0 && <span className={styles.late}> · {late} late</span>}
          </dd>
        </div>
        <div>
          <dt>Total value</dt>
          <dd className="mono">{formatMoney(value)}</dd>
        </div>
        <div>
          <dt>Expected revenue</dt>
          <dd className={`mono ${styles.expected}`}>{formatMoney(expected_revenue)}</dd>
        </div>
      </dl>
      <StageBar stages={board.columns.filter(({ stage }) => isOpen(stage))} />
    </section>
  );
}
