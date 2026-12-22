import { afterEach, describe, expect, test } from 'vitest';
import {
  addDays,
  formatDate,
  formatLongDate,
  formatMoney,
  formatShortDate,
  formatShortWhen,
  formatWhen,
  parseDate,
  toIsoDate,
} from './format';

test('money always shows its currency, with no cents', () => {
  expect(formatMoney(12500)).toBe('USD 12,500');
  expect(formatMoney(0)).toBe('USD 0');
  expect(formatMoney(1234567)).toBe('USD 1,234,567');
});

describe.each(['America/Los_Angeles', 'UTC', 'Asia/Tokyo', 'Pacific/Kiritimati'])(
  'dates in %s',
  (zone) => {
    const zoneBefore = process.env.TZ;
    afterEach(() => {
      process.env.TZ = zoneBefore;
    });

    test('are never off by a day', () => {
      process.env.TZ = zone;
      expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(zone);
      for (const iso of ['2026-01-01', '2026-03-12', '2026-09-30', '2028-02-29', '2026-12-31']) {
        expect(toIsoDate(parseDate(iso))).toBe(iso);
      }
      expect(formatDate('2026-03-12')).toBe('12 Mar 2026');
      expect(formatLongDate('2026-12-19')).toBe('Saturday 19 December 2026');
      expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
      expect(addDays('2026-03-08', 1)).toBe('2026-03-09');
    });
  },
);

test('a short date leaves out this year', () => {
  expect(formatShortDate('2026-09-04', '2026-12-19')).toBe('4 Sep');
  expect(formatShortDate('2027-02-26', '2026-12-19')).toBe('26 Feb 2027');
});

test('a time says today or yesterday, and the date before that', () => {
  expect(formatWhen('2026-12-19T14:05:00', '2026-12-19')).toBe('Today 14:05');
  expect(formatWhen('2026-12-18T09:30:00', '2026-12-19')).toBe('Yesterday 09:30');
  expect(formatWhen('2026-03-12T09:30:00', '2026-12-19')).toBe('12 Mar 2026');
});

test('a time in a narrow column is shorter', () => {
  expect(formatShortWhen('2026-12-19T14:05:00', '2026-12-19')).toBe('Today 14:05');
  expect(formatShortWhen('2026-12-18T09:30:00', '2026-12-19')).toBe('Yest. 09:30');
  expect(formatShortWhen('2026-12-14T09:30:00', '2026-12-19')).toBe('14 Dec');
  expect(formatShortWhen('2025-12-14T09:30:00', '2026-12-19')).toBe('14 Dec 2025');
});
