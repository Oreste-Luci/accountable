import {
  PointerSensor,
  useSensor,
  useSensors,
  type DndContextProps,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useEffect, useRef, useState } from 'react';
import type { Deal } from '../deals/api';
import type { Stage } from '../deals/stages';

/** Where a card would land: how many of the column's showing cards would be above it. */
export interface Slot {
  stage: Stage;
  index: number;
}

/** Measured as a card is picked up, in pixels. */
interface Start {
  /** The card's distance from the top of its list. */
  top: number;
  boardHeight: number;
}

/** How far outside the board the pointer can go and still drop a card on it. */
const MARGIN = 24;

/**
 * Dragging a card around the board. dnd-kit does the picking up, carrying and scrolling. This
 * works out where the card would land, from where the columns and cards are on screen.
 */
export function useCardDrag(onDrop: (card: Deal, slot: Slot) => void) {
  const boardRef = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const [dragged, setDragged] = useState<Deal | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [start, setStart] = useState<Start | null>(null);

  // A drag starts once the mouse has moved a little, so a click still opens the deal.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  useEffect(() => {
    const follow = (event: PointerEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY };
    };
    window.addEventListener('pointermove', follow, { capture: true });
    return () => window.removeEventListener('pointermove', follow, { capture: true });
  }, []);

  const findSlot = () => (boardRef.current ? slotAt(boardRef.current, pointer.current) : null);

  function stop() {
    setDragged(null);
    setSlot(null);
    setStart(null);
  }

  const dragProps: DndContextProps = {
    sensors,
    onDragStart: ({ active }: DragStartEvent) => {
      const board = boardRef.current!;
      const card = board.querySelector<HTMLElement>(`[data-card="${active.id}"]`)!;
      setStart({ top: card.offsetTop, boardHeight: board.offsetHeight });
      setDragged(active.data.current as Deal);
      setSlot(findSlot());
    },
    onDragMove: () => {
      const next = findSlot();
      setSlot((last) =>
        last?.stage === next?.stage && last?.index === next?.index ? last : next,
      );
    },
    onDragCancel: stop,
    onDragEnd: ({ active }) => {
      const landing = findSlot();
      if (landing) onDrop(active.data.current as Deal, landing);
      stop();
    },
  };

  return { boardRef, dragged, slot, start, dragProps };
}

function slotAt(board: HTMLElement, { x, y }: { x: number; y: number }): Slot | null {
  if (distance(x, board.getBoundingClientRect(), 'x') > MARGIN) return null;

  let nearest: HTMLElement | null = null;
  let best = [Infinity, Infinity];
  for (const column of board.querySelectorAll<HTMLElement>('[data-stage]')) {
    const box = column.getBoundingClientRect();
    const away = [distance(x, box, 'x'), distance(y, box, 'y')];
    if (away[0] < best[0] || (away[0] === best[0] && away[1] < best[1])) {
      nearest = column;
      best = away;
    }
  }
  if (!nearest) return null;

  const cards = [...nearest.querySelectorAll('[data-card]:not([data-dragged])')];
  const below = cards.findIndex((card) => {
    const { top, height } = card.getBoundingClientRect();
    return top + height / 2 > y;
  });
  return {
    stage: nearest.dataset.stage as Stage,
    index: below === -1 ? cards.length : below,
  };
}

function distance(point: number, box: DOMRect, axis: 'x' | 'y'): number {
  const [start, end] = axis === 'x' ? [box.left, box.right] : [box.top, box.bottom];
  return Math.max(start - point, 0, point - end);
}
