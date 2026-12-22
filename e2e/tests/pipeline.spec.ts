import type { Locator, Page, Request } from '@playwright/test';
import { dealsAt, fromApi, pick, pickDate, row, save, search, type ApiDeal } from '../app';
import { expect, test } from '../fixtures';

interface ApiBoard {
  open_deals: { count: number; value: number; expected_revenue: number; late: number };
  columns: { stage: string; count: number; value: number; cards: ApiDeal[] }[];
}

const readBoard = (page: Page) => fromApi<ApiBoard>(page, '/pipeline');
const cardsAt = async (page: Page, stage: string) =>
  (await readBoard(page)).columns.find((column) => column.stage === stage)!.cards;

const column = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const cards = (page: Page, name: string) => column(page, name).locator('[data-card]');
const card = (page: Page, deal: ApiDeal) => page.locator(`[data-card="${deal.id}"]`);
const money = (value: number) => `USD ${value.toLocaleString('en-US')}`;

/** The ids of the cards showing in a column, from the top. */
const shownIds = (page: Page, name: string) =>
  cards(page, name).evaluateAll((found) => found.map((one) => Number(one.dataset.card)));

async function openBoard(page: Page) {
  await page.goto('/pipeline');
  await expect(cards(page, 'New').first()).toBeVisible();
}

/** Drags a card onto another one: just above its middle, or just below. */
async function drag(page: Page, from: Locator, to: Locator, where: 'above' | 'below' = 'above') {
  await from.scrollIntoViewIfNeeded();
  const start = (await from.boundingBox())!;
  await page.mouse.move(start.x + 40, start.y + 20);
  await page.mouse.down();
  await page.mouse.move(start.x + 50, start.y + 26, { steps: 3 });
  await expect(page.getByTestId('lifted')).toBeVisible();
  // A space opens as the card gets there, which can push the target down. So look again, and
  // follow it, the way someone dragging a card would.
  for (let look = 0; look < 2; look++) {
    const end = (await to.boundingBox())!;
    const y = end.y + end.height * (where === 'above' ? 0.25 : 0.75);
    await page.mouse.move(end.x + end.width / 2, y, { steps: 10 });
  }
  await page.mouse.up();
  await expect(page.getByTestId('lifted')).toHaveCount(0);
}

/** Waits until every move has been saved and the board read again: no requests for a moment. */
async function settled(page: Page) {
  await expect
    .poll(() => Date.now() - quietSince(page), { message: 'requests to finish' })
    .toBeGreaterThan(400);
}

const requests = new WeakMap<Page, { open: Set<Request>; lastEnd: number }>();

/** When the page's last request ended, or now if one is still going. */
function quietSince(page: Page): number {
  const { open, lastEnd } = requests.get(page)!;
  return open.size > 0 ? Date.now() : lastEnd;
}

test.beforeEach(({ page }) => {
  const seen = { open: new Set<Request>(), lastEnd: Date.now() };
  requests.set(page, seen);
  const end = (request: Request) => {
    seen.open.delete(request);
    seen.lastEnd = Date.now();
  };
  page.on('request', (request) => seen.open.add(request));
  page.on('requestfinished', end);
  page.on('requestfailed', end);
});

test.describe('dragging', () => {
  test.use({ viewport: { width: 1400, height: 1000 } });

  test('a card keeps its new stage and place', async ({ page }) => {
    await openBoard(page);
    const [, moved] = await cardsAt(page, 'new');
    const proposal = await cardsAt(page, 'proposal');
    const expected = [proposal[0].id, moved.id, ...proposal.slice(1).map(({ id }) => id)];

    await drag(page, card(page, moved), card(page, proposal[1]));
    expect(await shownIds(page, 'Proposal')).toEqual(expected);
    await expect(card(page, moved)).toContainText('40%');
    await settled(page);

    await page.reload();
    await expect(cards(page, 'Proposal')).toHaveCount(expected.length);
    expect(await shownIds(page, 'Proposal')).toEqual(expected);

    await page.goto('/deals?stage=proposal');
    await search(page, moved.name);
    const inTable = page.getByRole('row').filter({ has: page.locator(`a[href="/deals/${moved.id}"]`) });
    await expect(inTable).toContainText('Proposal');
    await expect(inTable).toContainText('40%');
  });

  test('a card can change places within its column', async ({ page }) => {
    await openBoard(page);
    const before = await cardsAt(page, 'qualified');
    const [first, second, third, ...rest] = before.map(({ id }) => id);

    await drag(page, card(page, before[0]), card(page, before[2]), 'below');
    expect(await shownIds(page, 'Qualified')).toEqual([second, third, first, ...rest]);
    await settled(page);
    await page.reload();
    await expect(cards(page, 'Qualified')).toHaveCount(before.length);
    expect(await shownIds(page, 'Qualified')).toEqual([second, third, first, ...rest]);

    // And back up to the top.
    await drag(page, card(page, before[0]), card(page, before[1]), 'above');
    expect(await shownIds(page, 'Qualified')).toEqual([first, second, third, ...rest]);
  });

  test('the lifted card stays under the pointer, wherever it was in its column', async ({ page }) => {
    await openBoard(page);
    const deals = await cardsAt(page, 'qualified');
    for (const deal of deals.slice(0, 3)) {
      const start = (await card(page, deal).locator('article').boundingBox())!;
      const grabbed = { x: start.x + 40, y: start.y + 20 };
      await page.mouse.move(grabbed.x, grabbed.y);
      await page.mouse.down();
      // Down and up its own column, then into the next one.
      for (const [x, y] of [[10, 60], [10, -80], [260, 30]]) {
        await page.mouse.move(grabbed.x + x, grabbed.y + y, { steps: 5 });
        // Its tilt changes its outline, but not its middle.
        const middle = async () => {
          const box = (await page.getByTestId('lifted').boundingBox())!;
          const awayX = box.x + box.width / 2 - (start.x + start.width / 2 + x);
          const awayY = box.y + box.height / 2 - (start.y + start.height / 2 + y);
          return Math.max(Math.abs(awayX), Math.abs(awayY));
        };
        await expect.poll(middle, { message: `${deal.name} at ${x}, ${y}` }).toBeLessThan(8);
      }
      await page.keyboard.press('Escape');
      await page.mouse.up();
      await expect(page.getByTestId('lifted')).toHaveCount(0);
    }
  });

  test('a deal can be won, and reopened with its old close date', async ({ page }) => {
    await openBoard(page);
    const [deal] = await cardsAt(page, 'negotiation');
    const [newestWon] = await cardsAt(page, 'won');

    await drag(page, card(page, deal), card(page, newestWon));
    expect((await shownIds(page, 'Won'))[0]).toBe(deal.id);
    await settled(page);
    const won = await fromApi<ApiDeal>(page, `/deals/${deal.id}`);
    expect(won).toMatchObject({ stage: 'won', probability: 100 });
    expect(won.close_date).not.toBe(deal.close_date);

    await page.reload();
    await drag(page, card(page, deal), cards(page, 'Negotiation').first());
    expect((await shownIds(page, 'Negotiation'))[0]).toBe(deal.id);
    await settled(page);
    const reopened = await fromApi<ApiDeal>(page, `/deals/${deal.id}`);
    expect(reopened).toMatchObject({ stage: 'negotiation', close_date: deal.close_date });
  });

  test('the figures change before the save finishes', async ({ page }) => {
    await openBoard(page);
    const before = await readBoard(page);
    const [deal] = await cardsAt(page, 'new');
    const won = before.columns.find(({ stage }) => stage === 'won')!;

    let letGo = () => {};
    const held = new Promise<void>((resolve) => (letGo = resolve));
    await page.route('**/api/deals/*/move', async (route) => {
      await held;
      await route.continue();
    });
    await drag(page, card(page, deal), cards(page, 'Won').first());

    const openValue = before.open_deals.value - deal.value;
    await expect(column(page, 'Totals')).toContainText(money(openValue));
    await expect(column(page, 'Won').getByTestId('value')).toHaveText(money(won.value + deal.value));
    await expect(column(page, 'Won').getByTestId('count')).toHaveText(String(won.count + 1));
    // Still waiting: the backend hasn't heard of it.
    expect((await readBoard(page)).open_deals.value).toBe(before.open_deals.value);

    letGo();
    await settled(page);
    const after = await readBoard(page);
    expect(after.open_deals.value).toBe(openValue);
    await expect(column(page, 'Totals')).toContainText(money(after.open_deals.expected_revenue));
  });

  test('two quick drags both hold while saves are slow', async ({ page }) => {
    await openBoard(page);
    const [first, second] = await cardsAt(page, 'new');
    await page.route('**/api/deals/*/move', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 700));
      await route.continue();
    });
    await drag(page, card(page, first), cards(page, 'Qualified').first());
    await drag(page, card(page, second), cards(page, 'Qualified').first(), 'below');
    expect((await shownIds(page, 'Qualified')).slice(0, 2)).toEqual([first.id, second.id]);
    await settled(page);
    expect((await shownIds(page, 'Qualified')).slice(0, 2)).toEqual([first.id, second.id]);
    const saved = await cardsAt(page, 'qualified');
    expect(saved.slice(0, 2).map(({ id }) => id)).toEqual([first.id, second.id]);
  });

  test('a card dropped below the last match stays there once the filter is cleared', async ({ page }) => {
    await openBoard(page);
    const before = await readBoard(page);
    const [moved] = before.columns.find(({ stage }) => stage === 'new')!.cards;
    const proposal = before.columns.find(({ stage }) => stage === 'proposal')!.cards;
    const match = proposal[1];

    // Give just these two a name in common.
    for (const deal of [moved, match]) {
      const { organization_id, main_contact_id, stage, value } = deal;
      await page.request.put(`/api/deals/${deal.id}`, {
        data: { name: `Zebra ${deal.id}`, organization_id, main_contact_id, stage, value },
      });
    }
    await page.reload();
    const totals = await column(page, 'Totals').innerText();

    await page.getByRole('searchbox', { name: 'Filter deals' }).fill('zebra');
    await expect(page.locator('[data-card]')).toHaveCount(2);
    expect(await column(page, 'Totals').innerText()).toBe(totals);
    await expect(column(page, 'Proposal').getByTestId('count')).toHaveText(String(proposal.length));

    await drag(page, card(page, moved), card(page, match), 'below');
    await settled(page);
    await page.getByRole('searchbox', { name: 'Filter deals' }).fill('');
    const ids = proposal.map(({ id }) => id);
    await expect(cards(page, 'Proposal')).toHaveCount(ids.length + 1);
    expect(await shownIds(page, 'Proposal')).toEqual([ids[0], match.id, moved.id, ...ids.slice(2)]);
  });

  test('a drag given up with Escape changes nothing', async ({ page }) => {
    await openBoard(page);
    const before = await readBoard(page);
    const box = (await cards(page, 'New').first().boundingBox())!;
    await page.mouse.move(box.x + 40, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + 500, box.y + 100, { steps: 8 });
    await expect(page.getByTestId('lifted')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('lifted')).toHaveCount(0);
    await page.mouse.up();
    expect(await readBoard(page)).toEqual(before);
    await expect(page).toHaveURL('/pipeline');
  });

  test.describe('when a save fails', () => {
    test.use({ expectedMessages: [/500/] });

    test('the card goes back and a message says so', async ({ page }) => {
      await openBoard(page);
      const before = await readBoard(page);
      const [deal] = await cardsAt(page, 'new');
      await page.route('**/api/deals/*/move', (route) => route.fulfill({ status: 500, body: '' }));

      await drag(page, card(page, deal), cards(page, 'Proposal').first());
      await expect(page.getByText("Couldn't save the change. Try again.", { exact: true })).toBeVisible();
      expect((await shownIds(page, 'New'))[0]).toBe(deal.id);
      await expect(column(page, 'Totals')).toContainText(money(before.open_deals.expected_revenue));
    });

    test('only that move is undone', async ({ page }) => {
      await openBoard(page);
      const [first, second] = await cardsAt(page, 'new');
      const [top] = await cardsAt(page, 'proposal');
      await page.route('**/api/deals/*/move', async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        if (route.request().url().includes(`/deals/${first.id}/`)) {
          await route.fulfill({ status: 500, body: '' });
        } else {
          await route.continue();
        }
      });
      // The second is dropped right under the first, which then goes back.
      await drag(page, card(page, first), cards(page, 'Proposal').first(), 'below');
      await drag(page, card(page, second), card(page, first), 'below');
      expect((await shownIds(page, 'Proposal')).slice(0, 3)).toEqual([top.id, first.id, second.id]);

      await expect(page.getByText("Couldn't save the change. Try again.", { exact: true })).toBeVisible();
      await settled(page);
      expect((await shownIds(page, 'New'))[0]).toBe(first.id);
      expect((await shownIds(page, 'Proposal')).slice(0, 2)).toEqual([top.id, second.id]);
      const saved = await cardsAt(page, 'proposal');
      expect(saved.slice(0, 2).map(({ id }) => id)).toEqual([top.id, second.id]);
    });
  });
});

test('a deal can be added at the top of a column', async ({ page }) => {
  await openBoard(page);
  await page.getByRole('button', { name: 'Add a deal to Qualified' }).click();
  const form = page.getByRole('form', { name: 'Add a deal to Qualified' });
  await form.getByRole('button', { name: 'Add to Qualified' }).click();
  await expect(form.getByText('Enter a name')).toBeVisible();
  await expect(form.getByText('Choose a close date')).toBeVisible();

  const [known] = await dealsAt(page, 'new');
  await form.getByLabel('Name').fill('Robot study');
  await pick(page, 'Organization', known.organization_name);
  await pick(page, 'Main contact', known.main_contact_name);
  await form.getByLabel('Value (USD)').fill('12,500');
  await pickDate(page, 'Close date', 20);
  await form.getByRole('button', { name: 'Add to Qualified' }).click();
  await expect(form).toHaveCount(0);

  const newest = cards(page, 'Qualified').first();
  await expect(newest).toContainText('Robot study');
  await expect(newest).toContainText('USD 12,500');
  await expect(newest).toContainText('20%');
  await page.reload();
  await expect(newest).toContainText('Robot study');
});

test("the page's own button opens the full form", async ({ page }) => {
  await openBoard(page);
  await page.getByRole('button', { name: 'Add deal' }).click();
  const [known] = await dealsAt(page, 'new');
  await page.getByLabel('Name').fill('Robot arms');
  await pick(page, 'Organization', known.organization_name);
  await pick(page, 'Main contact', known.main_contact_name);
  await page.getByLabel('Value (USD)').fill('9000');
  await pickDate(page, 'Close date', 20);
  await save(page);
  await expect(cards(page, 'New').first()).toContainText('Robot arms');
});

test('late cards stand out, and clicking a card opens its deal', async ({ page }) => {
  await openBoard(page);
  const board = await readBoard(page);
  const open = board.columns.slice(0, 4).flatMap((one) => one.cards);
  const late = open.filter((deal) => deal.is_late);
  expect(late.length).toBeGreaterThan(0);
  await expect(column(page, 'Totals')).toContainText(`${late.length} late`);
  await expect(page.locator('[data-card]').getByText('Late', { exact: true })).toHaveCount(late.length);
  await expect(card(page, late[0]).getByText('Late', { exact: true })).toBeVisible();

  // Anywhere on the card, not only its name.
  await card(page, late[0]).click({ position: { x: 120, y: 90 } });
  await expect(page).toHaveURL(`/deals/${late[0].id}`);
  await page.goBack();
  const [won] = await cardsAt(page, 'won');
  await card(page, won).click();
  await expect(page).toHaveURL(`/deals/${won.id}`);
});

test('"See all won deals" opens the Deals table with only those', async ({ page }) => {
  await openBoard(page);
  const won = await dealsAt(page, 'won');
  await page.getByRole('link', { name: 'See all won deals' }).click();
  await expect(page).toHaveURL('/deals?stage=won');
  await expect(page.locator('tbody tr')).toHaveCount(won.length);
  await expect(page.locator('tbody tr td:nth-child(4)')).toHaveText(won.map(() => 'Won'));
  await expect(row(page, won[0].name).first()).toBeVisible();
});

test('a stage changed on the deal page puts the card at the top of its new column', async ({ page }) => {
  const deal = (await cardsAt(page, 'new')).at(-1)!;
  await page.request.post(`/api/deals/${deal.id}/move`, { data: { stage: 'negotiation' } });
  await openBoard(page);
  expect((await shownIds(page, 'Negotiation'))[0]).toBe(deal.id);
});
