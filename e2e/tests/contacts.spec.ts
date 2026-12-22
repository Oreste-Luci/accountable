import { choose, chooseFromMenu, firstColumn, pick, row, save, search } from '../app';
import { expect, test } from '../fixtures';

test('a contact can be added, found, edited and deleted, and each change is kept', async ({ page }) => {
  await page.goto('/contacts');
  await page.getByRole('button', { name: 'Add contact' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Choose an organization')).toBeVisible();
  await page.getByLabel('Name').fill('Zoe Zimmer');
  await pick(page, 'Organization', 'Halden Freight');
  await choose(page, 'Status', 'Customer');
  await page.getByLabel('Email').fill('zoe');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Enter an email address like jane@example.com')).toBeVisible();
  await page.getByLabel('Email').fill('zoe@halden.example');
  await save(page);

  await page.reload();
  await search(page, 'zoe@HALDEN');
  await expect(row(page, 'Zoe Zimmer')).toContainText('Halden Freight');
  await expect(row(page, 'Zoe Zimmer')).toContainText('Customer');

  // With no deals, they can move to another organization.
  await chooseFromMenu(page, 'Zoe Zimmer', 'Edit');
  await pick(page, 'Organization', 'Larkspur Retail');
  await save(page);
  await expect(row(page, 'Zoe Zimmer')).toContainText('Larkspur Retail');
  await page.reload();
  await expect(row(page, 'Zoe Zimmer')).toContainText('Larkspur Retail');

  await chooseFromMenu(page, 'Zoe Zimmer', 'Delete');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('No contacts match your search.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('No contacts match your search.')).toBeVisible();
});

test('contacts can be filtered by status, sorted and paged', async ({ page }) => {
  await page.goto('/contacts');
  await expect(page.getByTestId('page-range')).toHaveText('1–25 of 80');
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByTestId('page-range')).toHaveText('26–50 of 80');

  await choose(page, 'Status', 'Customer');
  await expect(page.getByTestId('page-range')).toHaveText('1–20 of 20');
  const statuses = page.locator('tbody tr td:nth-child(6)');
  await expect(statuses).toHaveText(Array(20).fill('Customer'));

  const ascending = await firstColumn(page);
  await page.getByRole('button', { name: 'Name' }).click();
  await expect.poll(() => firstColumn(page)).toEqual([...ascending].reverse());
  await page.reload();
  await expect(page.getByTestId('page-range')).toHaveText('1–20 of 20');
  await expect.poll(() => firstColumn(page)).toEqual([...ascending].reverse());
});

test("a deal's main contact can't be deleted or moved, and the deals are listed", async ({ page }) => {
  await page.goto('/contacts');
  await search(page, 'Priya Raman');
  await chooseFromMenu(page, 'Priya Raman', 'Delete');
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText("Priya Raman can't be deleted while they're the main contact");
  await expect(dialog.getByRole('link').first()).toHaveAttribute('href', /\/deals\/\d+/);
  await dialog.getByRole('button', { name: 'Close' }).click();

  await chooseFromMenu(page, 'Priya Raman', 'Edit');
  await pick(page, 'Organization', 'Halden Freight');
  await expect(page.getByRole('alert')).toContainText("can't move to another organization");
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.reload();
  await expect(row(page, 'Priya Raman')).toContainText('Corvid Software');
});
