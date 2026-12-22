import { describe, expect, test } from 'vitest';
import type { Deal } from '../deals/api';
import { STAGES, stageDetails, type Stage } from '../deals/stages';
import { applyMove, cardAbove, matchesFilter, type Board, type Move } from './board';

const TODAY = '2026-06-17';

function deal(id: number, stage: Stage, changes: Partial<Deal> = {}): Deal {
  const { usualProbability } = stageDetails(stage);
  const value = changes.value ?? 1000;
  return {
    id,
    name: `Deal ${id}`,
    stage,
    value,
    probability: usualProbability,
    expected_revenue: (value * usualProbability) / 100,
    close_date: '2026-07-01',
    expected_close_date: null,
    is_late: false,
    organization_id: 1,
    organization_name: 'Acme Ltd',
    main_contact_id: 1,
    main_contact_name: 'Jane Smith',
    ...changes,
  };
}

/** A board with these deals, with the figures the backend would give. */
function boardOf(...deals: Deal[]): Board {
  const empty = { count: 0, value: 0, expected_revenue: 0 };
  let board: Board = {
    open_deals: { ...empty, late: 0 },
    columns: STAGES.map(({ key }) => ({
      ...empty,
      stage: key,
      cards: deals.filter(({ stage }) => stage === key),
    })),
  };
  // Dropping a card where it already is works out that column's figures.
  for (const { key } of STAGES) {
    const first = column(board, key).cards[0];
    if (first) board = applyMove(board, { id: first.id, stage: key, above: [] }, TODAY);
  }
  return board;
}

const column = (board: Board, stage: Stage) => board.columns.find((c) => c.stage === stage)!;
const ids = (board: Board, stage: Stage) => column(board, stage).cards.map(({ id }) => id);
const card = (board: Board, id: number) =>
  board.columns.flatMap(({ cards }) => cards).find((found) => found.id === id)!;
const move = (board: Board, ...moves: Move[]) =>
  moves.reduce((result, next) => applyMove(result, next, TODAY), board);

describe('moving a card', () => {
  const board = boardOf(deal(1, 'new'), deal(2, 'new'), deal(3, 'new'), deal(4, 'proposal'));

  test('to another column updates both columns and the totals', () => {
    const after = move(board, { id: 2, stage: 'proposal', above: [4] });
    expect(ids(after, 'new')).toEqual([1, 3]);
    expect(ids(after, 'proposal')).toEqual([4, 2]);
    expect(card(after, 2)).toMatchObject({ stage: 'proposal', probability: 40, expected_revenue: 400 });
    expect(column(after, 'new')).toMatchObject({ count: 2, value: 2000, expected_revenue: 200 });
    expect(column(after, 'proposal')).toMatchObject({ count: 2, value: 2000, expected_revenue: 800 });
    expect(after.open_deals).toEqual({ count: 4, value: 4000, expected_revenue: 1000, late: 0 });
  });

  test('within its column changes only the order', () => {
    const typed = boardOf(deal(1, 'new', { probability: 35 }), deal(2, 'new'), deal(3, 'new'));
    const after = move(typed, { id: 1, stage: 'new', above: [2] });
    expect(ids(after, 'new')).toEqual([2, 1, 3]);
    expect(card(after, 1)).toBe(card(typed, 1));
    expect(after.open_deals).toEqual(typed.open_deals);
  });

  test('to the top, and into an empty column', () => {
    expect(ids(move(board, { id: 3, stage: 'new', above: [] }), 'new')).toEqual([3, 1, 2]);
    expect(ids(move(board, { id: 3, stage: 'qualified', above: [] }), 'qualified')).toEqual([3]);
  });

  test('twice leaves it as it was after once', () => {
    const once = move(board, { id: 2, stage: 'won', above: [] });
    expect(move(once, { id: 2, stage: 'won', above: [] })).toEqual(once);
  });

  test('that is no longer on the board changes nothing', () => {
    expect(move(board, { id: 99, stage: 'won', above: [] })).toBe(board);
  });

  test('leaves the board it started from alone', () => {
    const before = structuredClone(board);
    move(board, { id: 2, stage: 'won', above: [] });
    expect(board).toEqual(before);
  });
});

describe('won and lost', () => {
  const late = deal(1, 'negotiation', { close_date: '2026-06-01', is_late: true });

  test('a won deal closes today and leaves the open totals', () => {
    const after = move(boardOf(late), { id: 1, stage: 'won', above: [] });
    expect(card(after, 1)).toMatchObject({
      probability: 100,
      close_date: TODAY,
      expected_close_date: '2026-06-01',
      is_late: false,
    });
    expect(after.open_deals).toEqual({ count: 0, value: 0, expected_revenue: 0, late: 0 });
    expect(column(after, 'won')).toMatchObject({ count: 1, value: 1000, expected_revenue: 1000 });
  });

  test('a reopened deal gets its old date back, and can be late again', () => {
    const after = move(
      boardOf(late),
      { id: 1, stage: 'won', above: [] },
      { id: 1, stage: 'lost', above: [] },
      { id: 1, stage: 'new', above: [] },
    );
    expect(card(after, 1)).toMatchObject({
      probability: 10,
      close_date: '2026-06-01',
      expected_close_date: null,
      is_late: true,
    });
    expect(after.open_deals.late).toBe(1);
  });
});

describe('several moves', () => {
  const board = boardOf(deal(1, 'new'), deal(2, 'new'), deal(3, 'new'), deal(4, 'won'));
  const first: Move = { id: 1, stage: 'won', above: [4] };
  const second: Move = { id: 2, stage: 'won', above: [1, 4] };
  const third: Move = { id: 3, stage: 'lost', above: [] };

  test('all hold', () => {
    expect(ids(move(board, first, second, third), 'won')).toEqual([4, 1, 2]);
  });

  test('one that failed is undone, and the others stay', () => {
    const after = move(board, second, third);
    expect(ids(after, 'new')).toEqual([1]);
    // It was dropped under deal 1, which never got there, so it goes under deal 4.
    expect(ids(after, 'won')).toEqual([4, 2]);
    expect(ids(after, 'lost')).toEqual([3]);
    expect(cardAbove(board, second)).toBe(4);
  });
});

test('a half dollar rounds up, the same as in the backend', () => {
  const board = boardOf(deal(1, 'new', { value: 12_345 }));
  expect(board.open_deals.expected_revenue).toBe(1235);
  expect(column(board, 'new').expected_revenue).toBe(1235);
});

describe('the filter', () => {
  test('looks in the deal, organization and main contact names, ignoring capitals', () => {
    for (const text of ['deal 1', 'ACME', ' smith ', '']) {
      expect(matchesFilter(deal(1, 'new'), text)).toBe(true);
    }
    expect(matchesFilter(deal(1, 'new'), 'deal 2')).toBe(false);
  });

  test('a card dropped below the last match stays right below it, whatever is hidden', () => {
    const board = boardOf(deal(1, 'new'), deal(2, 'new'), deal(3, 'new'), deal(4, 'proposal'));
    // Only deals 2 and 4 are showing.
    expect(ids(move(board, { id: 4, stage: 'new', above: [2] }), 'new')).toEqual([1, 2, 4, 3]);
  });
});
