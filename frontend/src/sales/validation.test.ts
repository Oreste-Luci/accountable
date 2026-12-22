import { addDays, todayIso } from '@/shared/format';
import { describe, expect, test } from 'vitest';
import type { ZodType } from 'zod';
import { activitySchema } from './activities/validation';
import { contactSchema } from './contacts/validation';
import { dealSchema } from './deals/validation';
import { organizationSchema } from './organizations/validation';

/** The message under each field that has a problem. */
function problems(schema: ZodType, values: unknown): Record<string, string> {
  const result = schema.safeParse(values);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.'), issue.message]));
}

describe('organization', () => {
  const valid = { name: 'Acme Ltd', website: '', industry: '', notes: '' };

  test('only needs a name', () => {
    expect(problems(organizationSchema, valid)).toEqual({});
    expect(problems(organizationSchema, { ...valid, name: '  ' })).toEqual({ name: 'Enter a name' });
  });

  test('has a limit on length', () => {
    expect(problems(organizationSchema, { ...valid, name: 'x'.repeat(201) })).toEqual({
      name: 'Use 200 characters or fewer',
    });
  });
});

describe('contact', () => {
  const valid = {
    name: 'Jane Smith',
    organization: { id: 1, name: 'Acme Ltd' },
    email: '',
    phone: '',
    job_title: '',
    status: 'lead',
  };

  test('needs a name and an organization', () => {
    expect(problems(contactSchema, valid)).toEqual({});
    expect(problems(contactSchema, { ...valid, name: '', organization: null })).toEqual({
      name: 'Enter a name',
      organization: 'Choose an organization',
    });
  });

  test.each(['jane', 'jane@acme', 'jane smith@acme.example', '@acme.example'])(
    'does not take %s as an email address',
    (email) => {
      expect(problems(contactSchema, { ...valid, email })).toEqual({
        email: 'Enter an email address like jane@example.com',
      });
    },
  );

  test('takes a normal email address', () => {
    expect(problems(contactSchema, { ...valid, email: ' jane@acme.example ' })).toEqual({});
  });
});

describe('deal', () => {
  const valid = {
    name: 'Big deal',
    organization: { id: 1, name: 'Acme Ltd' },
    main_contact: { id: 2, name: 'Jane Smith' },
    stage: 'new',
    value: '12500',
    probability: '10',
    close_date: '2030-01-01',
  };

  test('says what is missing', () => {
    expect(problems(dealSchema, valid)).toEqual({});
    const empty = {
      ...valid,
      name: '',
      organization: null,
      main_contact: null,
      value: '',
      close_date: '',
    };
    expect(problems(dealSchema, empty)).toEqual({
      name: 'Enter a name',
      organization: 'Choose an organization',
      main_contact: 'Choose a main contact',
      value: 'Enter a value',
      close_date: 'Choose a close date',
    });
  });

  test.each([
    ['0', 0],
    ['12,500', 12500],
    ['USD 12,500', 12500],
    [' $900 ', 900],
  ])('reads the value %s', (value, dollars) => {
    expect(dealSchema.parse({ ...valid, value }).value).toBe(dollars);
  });

  test.each(['-5', '10.50', 'lots'])('does not take %s as a value', (value) => {
    expect(problems(dealSchema, { ...valid, value })).toEqual({
      value: 'Enter whole dollars, such as 12500',
    });
  });

  test('has a largest value', () => {
    expect(problems(dealSchema, { ...valid, value: '1000000001' })).toEqual({
      value: 'Enter USD 1,000,000,000 or less',
    });
  });

  test.each(['', '-1', '101', '5.5', 'x'])('does not take "%s" as a probability', (probability) => {
    expect(problems(dealSchema, { ...valid, probability })).toEqual({
      probability: 'Enter a whole number from 0 to 100',
    });
  });

  test('a won or lost deal cannot close in the future', () => {
    const tomorrow = addDays(todayIso(), 1);
    const message = { close_date: "A won or lost deal can't close in the future" };
    expect(problems(dealSchema, { ...valid, stage: 'won', close_date: tomorrow })).toEqual(message);
    expect(problems(dealSchema, { ...valid, stage: 'lost', close_date: todayIso() })).toEqual({});
    expect(problems(dealSchema, { ...valid, stage: 'negotiation', close_date: tomorrow })).toEqual({});
  });
});

describe('activity', () => {
  const valid = {
    kind: 'call',
    record: { type: 'deal', id: 1, name: 'Big deal' },
    description: 'Talked about price',
    date: '2026-06-17',
    time: '14:05',
    follow_up_date: '',
  };

  test('needs a description, a time and something to be for', () => {
    expect(problems(activitySchema, valid)).toEqual({});
    expect(
      problems(activitySchema, { ...valid, record: null, description: ' ', date: '', time: '' }),
    ).toEqual({
      record: 'Choose a contact or a deal',
      description: 'Enter a description',
      date: 'Choose a date',
      time: 'Enter a time like 14:05',
    });
  });

  test.each(['24:00', '9', '12:60', 'noon'])('does not take %s as a time', (time) => {
    expect(problems(activitySchema, { ...valid, time })).toEqual({ time: 'Enter a time like 14:05' });
  });

  test.each(['00:00', '9:30', '23:59'])('takes %s as a time', (time) => {
    expect(problems(activitySchema, { ...valid, time })).toEqual({});
  });
});
