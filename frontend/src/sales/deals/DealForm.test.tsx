import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, test, vi } from 'vitest';
import { addDays, formatDate, todayIso } from '@/shared/format';
import type { Deal } from './api';
import { DealForm } from './DealForm';

const deal: Deal = {
  id: 7,
  name: 'Big deal',
  stage: 'proposal',
  value: 12500,
  probability: 45,
  expected_revenue: 5625,
  close_date: addDays(todayIso(), 30),
  expected_close_date: null,
  is_late: false,
  organization_id: 1,
  organization_name: 'Acme Ltd',
  main_contact_id: 2,
  main_contact_name: 'Jane Smith',
};

/** What was sent to the backend, newest last. */
let saved: { method: string; path: string; body: unknown }[];

beforeEach(() => {
  saved = [];
  vi.stubGlobal('fetch', async (path: string, init: RequestInit) => {
    if (init.method !== 'GET') {
      saved.push({ method: init.method!, path, body: JSON.parse(String(init.body)) });
      return Response.json(deal);
    }
    if (path.startsWith('/api/organizations/options')) {
      return Response.json([
        { id: 1, name: 'Acme Ltd' },
        { id: 5, name: 'Beta Group' },
      ]);
    }
    const organization = new URL(path, 'http://app').searchParams.get('organization_id');
    return Response.json(organization === '1' ? [{ id: 2, name: 'Jane Smith' }] : []);
  });
});

function show(existing?: Deal) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <DealForm deal={existing} onClose={() => {}} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

async function chooseStage(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole('combobox', { name: 'Stage' }));
  await user.click(await screen.findByRole('option', { name }));
}

async function save(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(saved).toHaveLength(1));
  return saved[0].body as Record<string, unknown>;
}

const probability = () => screen.getByLabelText('Probability of close (%)');

test('changing the organization clears the main contact', async () => {
  const user = show(deal);
  expect(screen.getByRole('combobox', { name: 'Main contact' })).toHaveValue('Jane Smith');

  const organization = screen.getByRole('combobox', { name: /Organization/ });
  await user.clear(organization);
  await user.type(organization, 'Beta');
  await user.click(await screen.findByRole('option', { name: 'Beta Group' }));

  await waitFor(() =>
    expect(screen.getByRole('combobox', { name: 'Main contact' })).toHaveValue(''),
  );
  expect(await screen.findByText(/No contacts at Beta Group yet/)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Add one' })).toBeVisible();
});

test('changing the stage fills in its usual probability, and leaves it to the backend', async () => {
  const user = show(deal);
  await chooseStage(user, 'Negotiation');
  expect(probability()).toHaveValue('60');

  const body = await save(user);
  expect(body).toMatchObject({ stage: 'negotiation', value: 12500 });
  expect(body).not.toHaveProperty('probability');
  expect(body).not.toHaveProperty('close_date');
});

test('a probability typed after the stage is sent, even if it is the same number', async () => {
  const user = show(deal);
  await chooseStage(user, 'Negotiation');
  await user.clear(probability());
  await user.type(probability(), '45');
  expect(await save(user)).toMatchObject({ stage: 'negotiation', probability: 45 });
});

test('going back to the stage it had brings back its own probability', async () => {
  const user = show(deal);
  await chooseStage(user, 'Won');
  expect(probability()).toHaveValue('100');
  expect(screen.getByRole('button', { name: /Close date/ })).toHaveTextContent(formatDate(todayIso()));

  await chooseStage(user, 'Proposal');
  expect(probability()).toHaveValue('45');
  expect(screen.getByRole('button', { name: /Close date/ })).toHaveTextContent(
    formatDate(deal.close_date),
  );
});
