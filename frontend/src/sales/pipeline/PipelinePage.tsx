import { DndContext, DragOverlay } from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/shared/ui/Button';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Panel } from '@/shared/ui/Panel';
import { SearchBox } from '@/shared/ui/SearchBox';
import type { Deal } from '../deals/api';
import { DealForm } from '../deals/DealForm';
import { isOpen } from '../deals/stages';
import { useMoveDeal, usePipeline } from './api';
import { matchesFilter, type Board, type BoardColumn } from './board';
import { ClosedColumn, StageColumn } from './Columns';
import { ClosedRow, DealCard } from './DealCard';
import styles from './PipelinePage.module.css';
import { TotalsStrip } from './TotalsStrip';
import { useCardDrag, type Slot } from './useCardDrag';

export function PipelinePage() {
  const { board, isError } = usePipeline();
  const [filter, setFilter] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  return (
    <>
      <PageHeader title="Pipeline" note="Drag a card to change its stage or its place">
        <SearchBox label="Filter deals" value={filter} onChange={setFilter} />
        <Button look="primary" onClick={() => setIsAdding(true)}>
          <Plus size={16} />
          Add deal
        </Button>
      </PageHeader>
      {isError && !board && (
        <Panel>Couldn't load the pipeline. Check that Accountable is still running.</Panel>
      )}
      {board && (
        <>
          <TotalsStrip board={board} />
          <BoardView board={board} filter={filter} />
        </>
      )}
      {isAdding && <DealForm onClose={() => setIsAdding(false)} />}
    </>
  );
}

function BoardView({ board, filter }: { board: Board; filter: string }) {
  const move = useMoveDeal();
  const showing = useMemo(
    () =>
      new Map(
        board.columns.map(({ stage, cards }) => [
          stage,
          cards.filter((card) => matchesFilter(card, filter)),
        ]),
      ),
    [board, filter],
  );
  const { boardRef, dragged, slot, start, dragProps } = useCardDrag(drop);

  function drop(card: Deal, { stage, index }: Slot) {
    const ids = showing.get(stage)!.map(({ id }) => id);
    // Dropped back where it was.
    if (ids.indexOf(card.id) === index) return;
    const above = ids.filter((id) => id !== card.id).slice(0, index).reverse();
    move.mutate({ id: card.id, stage, above });
  }

  const propsFor = (column: BoardColumn) => ({
    column,
    cards: showing.get(column.stage)!,
    dragged,
    draggedTop: start?.top,
    slotIndex: slot?.stage === column.stage ? slot.index : null,
  });

  return (
    <DndContext {...dragProps}>
      {/* It keeps its height during a drag, so the page doesn't jump when a long column gets shorter. */}
      <div className={styles.board} ref={boardRef} style={{ minHeight: start?.boardHeight }}>
        {board.columns.map(
          (column) =>
            isOpen(column.stage) && <StageColumn key={column.stage} {...propsFor(column)} />,
        )}
        <div className={styles.closed}>
          {board.columns.map(
            (column) =>
              !isOpen(column.stage) && <ClosedColumn key={column.stage} {...propsFor(column)} />,
          )}
        </div>
      </div>
      <DragOverlay dropAnimation={null}>
        {dragged && (
          <div className={styles.lifted} data-testid="lifted">
            {isOpen(dragged.stage) ? <DealCard deal={dragged} /> : <ClosedRow deal={dragged} />}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
