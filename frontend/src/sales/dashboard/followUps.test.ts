import { describe, expect, test } from 'vitest';
import { groupFollowUps, groupOf } from './followUps';

describe('the group a follow-up goes in', () => {
  test.each([
    ['2026-06-16', 'Overdue'],
    ['2026-06-17', 'Today'],
    ['2026-06-18', 'Tomorrow'],
    ['2026-06-19', 'This week'],
    ['2026-06-21', 'This week'],
    ['2026-06-22', 'Next week'],
    ['2026-06-28', 'Next week'],
    ['2026-06-29', 'Later'],
  ])('on a Wednesday, %s is %s', (due, group) => {
    expect(groupOf(due, '2026-06-17')).toBe(group);
  });

  test.each([
    ['2026-06-22', 'Tomorrow'],
    ['2026-06-23', 'Next week'],
    ['2026-06-28', 'Next week'],
    ['2026-06-29', 'Later'],
  ])('on a Sunday, %s is %s', (due, group) => {
    expect(groupOf(due, '2026-06-21')).toBe(group);
  });

  test('on a Saturday, nothing is left for this week', () => {
    expect(groupOf('2026-06-21', '2026-06-20')).toBe('Tomorrow');
    expect(groupOf('2026-06-22', '2026-06-20')).toBe('Next week');
  });

  test('on a Monday, the whole week is ahead', () => {
    expect(groupOf('2026-06-21', '2026-06-15')).toBe('This week');
    expect(groupOf('2026-06-22', '2026-06-15')).toBe('Next week');
  });

  test('works across the end of a year', () => {
    expect(groupOf('2027-01-01', '2026-12-31')).toBe('Tomorrow');
    expect(groupOf('2027-01-03', '2026-12-31')).toBe('This week');
    expect(groupOf('2027-01-04', '2026-12-31')).toBe('Next week');
  });
});

test('groups come in order, earliest first, without empty ones', () => {
  const items = [
    { id: 1, follow_up_date: '2026-06-18' },
    { id: 2, follow_up_date: '2026-06-10' },
    { id: 4, follow_up_date: '2026-06-01' },
    { id: 3, follow_up_date: '2026-06-01' },
  ];
  const groups = groupFollowUps(items, '2026-06-17');
  expect(groups.map(({ name, items: found }) => [name, found.map(({ id }) => id)])).toEqual([
    ['Overdue', [3, 4, 2]],
    ['Tomorrow', [1]],
  ]);
});
