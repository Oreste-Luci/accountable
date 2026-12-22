import { todayIso } from '@/shared/format';
import type { Deal } from '../deals/api';
import { closeDateAt } from '../deals/closeDateAt';
import { isOpen, stageDetails, type Stage } from '../deals/stages';

export interface Totals {
  count: number;
  value: number;
  expected_revenue: number;
}

export interface BoardColumn extends Totals {
  stage: Stage;
  cards: Deal[];
}

export interface Board {
  open_deals: Totals & { late: number };
  columns: BoardColumn[];
}

/** A card dropped in a place on the board. */
export interface Move {
  id: number;
  stage: Stage;
  /**
   * The cards that were showing above it, nearest first. It goes after the first one that's
   * still in the column, so it lands well even if an earlier move fails.
   */
  above: number[];
}

/** Same rule as the backend: add up first, then round once, with half a dollar going up. */
function totalsOf(cards: Deal[]): Totals {
  const weighted = cards.reduce((sum, card) => sum + card.value * card.probability, 0);
  return {
    count: cards.length,
    value: cards.reduce((sum, card) => sum + card.value, 0),
    expected_revenue: Math.floor((weighted + 50) / 100),
  };
}

function withTotals(columns: BoardColumn[]): Board {
  const open = columns.filter(({ stage }) => isOpen(stage)).flatMap(({ cards }) => cards);
  return {
    open_deals: { ...totalsOf(open), late: open.filter((card) => card.is_late).length },
    columns,
  };
}

/** The deal as it will be at another stage, before the backend has answered. */
function atStage(deal: Deal, stage: Stage, today: string): Deal {
  if (stage === deal.stage) return deal;
  const probability = stageDetails(stage).usualProbability;
  const closeDate = closeDateAt(deal, stage, today);
  let expectedCloseDate = deal.expected_close_date;
  if (isOpen(stage)) expectedCloseDate = null;
  else if (isOpen(deal.stage)) expectedCloseDate = deal.close_date;
  return {
    ...deal,
    stage,
    probability,
    expected_revenue: Math.floor((deal.value * probability + 50) / 100),
    close_date: closeDate,
    expected_close_date: expectedCloseDate,
    is_late: isOpen(stage) && closeDate < today,
  };
}

/** The card a move puts its deal right after, or nothing for the top of the column. */
export function cardAbove(board: Board, { id, stage, above }: Move): number | null {
  const cards = board.columns.find((column) => column.stage === stage)?.cards ?? [];
  const inColumn = new Set(cards.map((card) => card.id));
  return above.find((other) => other !== id && inColumn.has(other)) ?? null;
}

/** The board after a move. Doing the same move twice changes nothing more. */
export function applyMove(board: Board, move: Move, today = todayIso()): Board {
  const deal = board.columns.flatMap(({ cards }) => cards).find(({ id }) => id === move.id);
  if (!deal) return board;
  const after = cardAbove(board, move);

  return withTotals(
    board.columns.map((column) => {
      if (column.stage !== deal.stage && column.stage !== move.stage) return column;
      const cards = column.cards.filter(({ id }) => id !== move.id);
      if (column.stage === move.stage) {
        // With nothing above it, findIndex gives -1 and the card goes to the top.
        const place = cards.findIndex(({ id }) => id === after) + 1;
        cards.splice(place, 0, atStage(deal, move.stage, today));
      }
      return { ...column, cards, ...totalsOf(cards) };
    }),
  );
}

/** Puts in a deal as the backend saved it. */
export function withSavedDeal(board: Board, saved: Deal): Board {
  return withTotals(
    board.columns.map((column) => {
      if (!column.cards.some(({ id }) => id === saved.id)) return column;
      const cards = column.cards.map((card) => (card.id === saved.id ? saved : card));
      return { ...column, cards, ...totalsOf(cards) };
    }),
  );
}

/** Whether a card has the text in its name, organization or main contact. */
export function matchesFilter(card: Deal, text: string): boolean {
  const wanted = text.trim().toLowerCase();
  return [card.name, card.organization_name, card.main_contact_name].some((name) =>
    name.toLowerCase().includes(wanted),
  );
}
