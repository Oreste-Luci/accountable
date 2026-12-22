import { choose, chooseFromMenu, dealsAt, firstColumn, fromApi, pick, pickDate, row, save, search, type ApiDeal } from '../app';
import { expect, test } from '../fixtures';

test('a deal can be added, found, edited and deleted, and each change is kept', async ({ page }) => {
  await page.goto('/deals');
  await page.getByRole('button', { name: 'Add deal' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Choose a close date')).toBeVisible();

  await page.getByLabel('Name').fill('Zinc roofing');
  await expect(page.getByLabel('Main contact')).toBeDisabled();
  await pick(page, 'Organization', 'Corvid Software');

  // Only this organization's people are offered.
  await page.getByRole('combobox', { name: 'Main contact' }).click();
  await expect(page.getByRole('option')).toHaveCount(4);
  await page.getByRole('option', { name: 'Priya Raman' }).click();
  await page.getByLabel('Value (USD)').fill('12,500');
  const closeDate = await pickDate(page, 'Close date', 40);
  await save(page);

  await page.reload();
  await search(page, 'ZINC');
  for (const text of ['Corvid Software', 'Priya Raman', 'New', 'USD 12,500', '10%', 'USD 1,250', closeDate]) {
    await expect(row(page, 'Zinc roofing')).toContainText(text);
  }

  await chooseFromMenu(page, 'Zinc roofing', 'Edit');
  await page.getByLabel('Name').fill('Zinc cladding');
  await choose(page, 'Stage', 'Proposal');
  await expect(page.getByLabel('Probability of close (%)')).toHaveValue('40');
  await save(page);
  await page.reload();
  await expect(row(page, 'Zinc cladding')).toContainText('USD 5,000');

  // The stage change is one of its activities.
  await chooseFromMenu(page, 'Zinc cladding', 'Delete');
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('1 activity or follow-up will be deleted too.');
  await dialog.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('No deals match your search.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('No deals match your search.')).toBeVisible();
});

test('changing the organization clears the main contact', async ({ page }) => {
  await page.goto('/deals');
  await page.locator('tbody tr').first().getByRole('button', { name: /^Actions/ }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await expect(page.getByRole('combobox', { name: 'Main contact' })).not.toHaveValue('');
  await pick(page, 'Organization', 'Blue Kite Studio');
  await expect(page.getByRole('combobox', { name: 'Main contact' })).toHaveValue('');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Choose a main contact')).toBeVisible();
});

test('an organization with no contacts offers to add one, and then chooses them', async ({ page }) => {
  await page.request.post('/api/organizations', { data: { name: 'Empty Ltd' } });
  await page.goto('/deals');
  await page.getByRole('button', { name: 'Add deal' }).click();
  await pick(page, 'Organization', 'Empty Ltd');
  await expect(page.getByText('No contacts at Empty Ltd yet.')).toBeVisible();
  await page.getByRole('button', { name: 'Add one' }).click();
  const contactForm = page.getByRole('dialog', { name: 'Add contact' });
  await contactForm.getByLabel('Name').fill('First Person');
  await contactForm.getByRole('button', { name: 'Save' }).click();
  await expect(contactForm).toBeHidden();
  await expect(page.getByRole('combobox', { name: 'Main contact' })).toHaveValue('First Person');
});

test('deals can be filtered by stage and sorted by value', async ({ page }) => {
  await page.goto('/deals');
  await expect(page.getByTestId('page-range')).toHaveText('1–25 of 60');
  await choose(page, 'Stage', 'Won');
  await expect(page).toHaveURL(/stage=won/);
  await expect(page.getByTestId('page-range')).toHaveText('1–20 of 20');

  await page.getByRole('button', { name: 'Value' }).click();
  const won = await dealsAt(page, 'won');
  const byValue = [...won].sort((a, b) => a.value - b.value || a.id - b.id).map((deal) => deal.name);
  await expect.poll(() => firstColumn(page)).toEqual(byValue);
  await page.reload();
  await expect.poll(() => firstColumn(page)).toEqual(byValue);
});

test('late deals stand out, and no others do', async ({ page }) => {
  const { items } = await fromApi<{ items: ApiDeal[] }>(page, '/deals?stage=negotiation');
  await page.goto('/deals?stage=negotiation');
  const late = items.filter((deal) => deal.is_late);
  expect(late.length).toBeGreaterThan(0);
  await expect(page.getByText('Late', { exact: true })).toHaveCount(late.length);
  await expect(page.locator('tbody tr').filter({ hasText: 'Late' }).first()).toContainText(late[0].organization_name);
});

test('sorting does not move the headings, so a second click reverses the sort', async ({ page }) => {
  await page.goto('/deals');
  const heading = page.getByRole('columnheader', { name: 'Value' });
  const row = page.getByRole('row', { name: /Close date/ });
  await expect(page.getByTestId('page-range')).toBeVisible();
  const before = await row.boundingBox();
  const spot = (await heading.getByRole('button').boundingBox())!;

  await page.mouse.click(spot.x + spot.width / 2, spot.y + spot.height / 2);
  await expect(heading).toHaveAttribute('aria-sort', 'ascending');
  expect((await row.boundingBox())!.height).toBe(before!.height);

  await page.mouse.click(spot.x + spot.width / 2, spot.y + spot.height / 2);
  await expect(heading).toHaveAttribute('aria-sort', 'descending');
});
