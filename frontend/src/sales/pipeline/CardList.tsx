import { useDraggable } from '@dnd-kit/core';
import { Fragment, useState, type ComponentType, type ReactNode } from 'react';
import type { Deal } from '../deals/api';
import styles from './CardList.module.css';

/** Thousands of cards would make dragging slow, so a long column starts with this many. */
const SHOWN_AT_FIRST = 50;

interface Props {
  cards: Deal[];
  /** How one deal looks in this column. */
  Card: ComponentType<{ deal: Deal }>;
  /** The card being dragged, if any. */
  dragged: Deal | null;
  /** How far down its list that card was when it was picked up, in pixels. */
  draggedTop: number | undefined;
  /** How many cards would be above the dragged one, if it would land in this column. */
  slotIndex: number | null;
  slotClassName: string;
}

/** A column's cards, with a space where the dragged one would land. */
export function CardList({ cards, Card, dragged, draggedTop, slotIndex, slotClassName }: Props) {
  const [limit, setLimit] = useState(SHOWN_AT_FIRST);
  const slot = <li aria-hidden="true" className={`${styles.slot} ${slotClassName}`} />;

  let above = 0;
  return (
    <>
      <ul className={styles.list}>
        {cards.slice(0, limit).map((deal) => {
          const isDragged = deal.id === dragged?.id;
          const slotHere = !isDragged && above === slotIndex;
          if (!isDragged) above += 1;
          return (
            <Fragment key={deal.id}>
              {slotHere && slot}
              <DraggableCard deal={deal} isDragged={isDragged} top={isDragged ? draggedTop : undefined}>
                <Card deal={deal} />
              </DraggableCard>
            </Fragment>
          );
        })}
        {above === slotIndex && slot}
      </ul>
      {cards.length > limit && (
        <button
          type="button"
          className={styles.more}
          onClick={() => setLimit(limit + SHOWN_AT_FIRST)}
        >
          Show more ({cards.length - limit} hidden)
        </button>
      )}
    </>
  );
}

interface DraggableCardProps {
  deal: Deal;
  isDragged: boolean;
  top: number | undefined;
  children: ReactNode;
}

function DraggableCard({ deal, isDragged, top, children }: DraggableCardProps) {
  const { setNodeRef, listeners } = useDraggable({ id: deal.id, data: deal });
  return (
    <li
      ref={setNodeRef}
      {...listeners}
      data-card={deal.id}
      // A copy follows the pointer. The card itself is hidden until it's dropped, but stays where
      // it was, because dnd-kit places the copy from there.
      style={{ top }}
      data-dragged={isDragged || undefined}
      className={isDragged ? `${styles.card} ${styles.dragged}` : styles.card}
    >
      {children}
    </li>
  );
}
