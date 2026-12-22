import type { Page } from '@playwright/test';
import { choose, dealsAt, fromApi, pick, pickDate, save } from '../app';
import { expect, test } from '../fixtures';

interface ApiDashboard {
  open_deals: { count: number; value: number; expected_revenue: number };
  won: { this_month: number; last_12_months: number; months: { revenue: number; deals: number }[] };
  funnel: { stage: string; value: number }[];
  follow_ups: { due: { description: string }[]; later: number };
}

const readDashboard = (page: Page) => fromApi<ApiDashboard>(page, '/dashboard');
const money = (value: number) => `USD ${value.toLocaleString('en-US')}`;
const panel = (page: Page, name: string) => page.getByRole('region', { name, exact: true });

test('the charts are drawn, with the figures the backend gives', async ({ page }) => {
  const data = await readDashboard(page);
  await page.goto('/');
  await expect(page.getByTestId('expected')).toHaveText(money(data.open_deals.expected_revenue));
  await expect(page.getByTestId('won-month')).toHaveText(money(data.won.this_month));
  await expect(page.getByTestId('won-year')).toHaveText(money(data.won.last_12_months));

  const revenue = panel(page, 'Summary');
  await expect(revenue.locator('.recharts-area-curve')).toBeVisible();
  await expect(revenue.getByRole('table').locator('td')).toHaveText(
    data.won.months.map((month) => money(month.revenue)),
  );
  const won = panel(page, 'Deals won by month');
  const monthsWithDeals = data.won.months.filter(({ deals }) => deals > 0).length;
  await expect(won.locator('path.recharts-rectangle')).toHaveCount(monthsWithDeals);

  const funnel = panel(page, 'Sales funnel');
  await expect(funnel.locator('.recharts-trapezoid')).toHaveCount(5);
  for (const { stage, value } of data.funnel) {
    await expect(page.getByTestId(`funnel-${stage}`)).toContainText(money(value));
  }
});

test('a chart shows the exact figure under the mouse', async ({ page }) => {
  await page.goto('/');
  const chart = panel(page, 'Summary').locator('svg.recharts-surface');
  const box = (await chart.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator('.recharts-tooltip-wrapper').first()).toContainText(/USD [\d,]+/);
});

test('winning a deal changes the figures and the charts', async ({ page }) => {
  const before = await readDashboard(page);
  const [deal] = await dealsAt(page, 'negotiation');
  await page.goto(`/deals/${deal.id}`);
  await choose(page, 'Stage', 'Won');
  await expect(page.getByText('Moved from Negotiation to Won')).toBeVisible();

  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click();
  await expect(page.getByTestId('won-month')).toHaveText(money(before.won.this_month + deal.value));
  await expect(page.getByTestId('open')).toContainText(money(before.open_deals.value - deal.value));
  await expect(page.getByTestId('open')).toContainText(`${before.open_deals.count - 1} deals`);
  const thisMonth = before.won.months.at(-1)!;
  await expect(panel(page, 'Summary').getByRole('table').locator('td').last()).toHaveText(
    money(thisMonth.revenue + deal.value),
  );
  await expect(
    panel(page, 'Deals won by month').getByRole('table').locator('td').last(),
  ).toHaveText(String(thisMonth.deals + 1));
  const won = before.funnel.find(({ stage }) => stage === 'won')!;
  await expect(page.getByTestId('funnel-won')).toContainText(money(won.value + deal.value));

  const newest = panel(page, 'Recent activity').getByRole('listitem').first();
  await expect(newest).toContainText(`${deal.name} moved from Negotiation to Won`);
  await newest.getByRole('link').click();
  await expect(page).toHaveURL(`/deals/${deal.id}`);
});

test('a follow-up logged here can be ticked and unticked, and is gone on the next visit', async ({ page }) => {
  const [deal] = await dealsAt(page, 'qualified');
  await page.goto('/');
  await page.getByRole('button', { name: 'Log activity' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Choose a contact or a deal')).toBeVisible();
  await choose(page, 'For a', 'Deal');
  await pick(page, 'Deal', deal.name);
  await page.getByLabel('Description').fill('Send the signed copy');
  await pickDate(page, 'Follow-up date', 1);
  await save(page);

  const tomorrow = panel(page, 'Tomorrow');
  const item = tomorrow.getByRole('listitem').filter({ hasText: 'Send the signed copy' });
  await expect(item).toContainText(deal.name);
  await expect(panel(page, 'Recent activity').getByRole('listitem').first()).toContainText(
    'Send the signed copy',
  );

  const done = page.getByRole('checkbox', { name: 'Follow-up done: Send the signed copy' });
  const isWaiting = async () =>
    (await readDashboard(page)).follow_ups.due.some(
      ({ description }) => description === 'Send the signed copy',
    );
  await done.click();
  await expect(done).toBeChecked();
  await expect.poll(isWaiting).toBe(false);
  await expect(done).toBeEnabled();
  await expect(done).toBeChecked();
  await done.click();
  await expect(done).not.toBeChecked();
  await expect.poll(isWaiting).toBe(true);

  await expect(done).toBeEnabled();
  await done.click();
  await expect.poll(isWaiting).toBe(false);
  await page.getByRole('navigation').getByRole('link', { name: 'Deals' }).click();
  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click();
  await expect(page.getByRole('heading', { name: 'Follow-ups' })).toBeVisible();
  await expect(done).toHaveCount(0);
});

test('overdue follow-ups come first, and later ones are counted', async ({ page }) => {
  await page.goto('/');
  const followUps = panel(page, 'Follow-ups');
  await expect(followUps.getByRole('heading', { level: 3 }).first()).toContainText('Overdue');
  await expect(followUps.getByText(/more after/)).toHaveCount(0);

  await page.getByRole('button', { name: 'Log activity' }).click();
  await pick(page, 'Contact', 'Priya Raman');
  await page.getByLabel('Description').fill('Yearly review');
  await pickDate(page, 'Follow-up date', 40);
  await save(page);
  await expect(followUps.getByText(/^1 more after \d+ \w+/)).toBeVisible();
});

test('a deal can be added from here', async ({ page }) => {
  const before = await readDashboard(page);
  const [known] = await dealsAt(page, 'new');
  await page.goto('/');
  await page.getByRole('button', { name: 'Add deal' }).click();
  await page.getByLabel('Name').fill('Robot arms');
  await pick(page, 'Organization', known.organization_name);
  await pick(page, 'Main contact', known.main_contact_name);
  await page.getByLabel('Value (USD)').fill('9000');
  await pickDate(page, 'Close date', 20);
  await save(page);
  await expect(page.getByTestId('open')).toContainText(money(before.open_deals.value + 9000));
});
