import { Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { formatMoney } from '@/shared/format';
import { IconButton } from '@/shared/ui/Button';
import type { Deal } from '../deals/api';
import { stageDetails } from '../deals/stages';
import type { BoardColumn } from './board';
import { CardList } from './CardList';
import styles from './Columns.module.css';
import { ClosedRow, DealCard } from './DealCard';
import { QuickAddDeal } from './QuickAddDeal';

interface Props {
  column: BoardColumn;
  /** The column's cards that match the filter. */
  cards: Deal[];
  dragged: Deal | null;
  draggedTop: number | undefined;
  slotIndex: number | null;
}

/** An open stage, with its cards. */
export function StageColumn({ column, ...list }: Props) {
  const { name } = stageDetails(column.stage);
  const [isAdding, setIsAdding] = useState(false);
  return (
    <section className={styles.open} data-stage={column.stage} aria-label={name}>
      <Heading column={column}>
        <IconButton
          label={`Add a deal to ${name}`}
          className={styles.add}
          onClick={() => setIsAdding(true)}
        >
          <Plus size={14} />
        </IconButton>
      </Heading>
      {isAdding && <QuickAddDeal stage={column.stage} onClose={() => setIsAdding(false)} />}
      <CardList {...list} Card={DealCard} slotClassName={styles.cardSlot} />
    </section>
  );
}

/** Won or Lost, as a short list of the deals closed lately. */
export function ClosedColumn({ column, ...list }: Props) {
  const { name } = stageDetails(column.stage);
  return (
    <section className={styles.closed} data-stage={column.stage} aria-label={name}>
      <Heading column={column}>
        <span className={styles.period}>Last 90 days</span>
      </Heading>
      <CardList {...list} Card={ClosedRow} slotClassName={styles.rowSlot} />
      <Link to={`/deals?stage=${column.stage}`} className={styles.all}>
        See all {name.toLowerCase()} deals
      </Link>
    </section>
  );
}

function Heading({ column, children }: { column: BoardColumn; children: ReactNode }) {
  const { name, color } = stageDetails(column.stage);
  return (
    <header className={styles.heading}>
      <div className={styles.name}>
        <span className={styles.dot} style={{ background: color }} />
        <h2>{name}</h2>
        <span className={`mono ${styles.count}`} data-testid="count">
          {column.count}
        </span>
        <div className={styles.aside}>{children}</div>
      </div>
      <dl className={styles.totals}>
        <dt>Value</dt>
        <dd className="mono" data-testid="value">
          {formatMoney(column.value)}
        </dd>
        <dt>Expected</dt>
        <dd className="mono" data-testid="expected">
          {formatMoney(column.expected_revenue)}
        </dd>
      </dl>
    </header>
  );
}
