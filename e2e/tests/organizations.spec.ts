import { chooseFromMenu, firstColumn, row, save, search } from '../app';
import { expect, test } from '../fixtures';

test('an organization can be added, found, edited and deleted, and each change is kept', async ({ page }) => {
  await page.goto('/organizations');
  await page.getByRole('button', { name: 'Add organization' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Enter a name')).toBeVisible();
  await page.getByLabel('Name').fill('Zebra Printing');
  await page.getByLabel('Website').fill('zebra.example');
  await page.getByLabel('Industry').fill('Printing');
  await save(page);

  await page.reload();
  await search(page, 'ZEBRA');
  await expect(page.getByTestId('page-range')).toHaveText('1–1 of 1');
  await expect(row(page, 'Zebra Printing')).toContainText('zebra.example');

  await chooseFromMenu(page, 'Zebra Printing', 'Edit');
  await page.getByLabel('Name').fill('Zebra Press');
  await save(page);
  await expect(row(page, 'Zebra Press')).toBeVisible();
  await page.reload();
  await expect(row(page, 'Zebra Press')).toBeVisible();

  await chooseFromMenu(page, 'Zebra Press', 'Delete');
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('Delete Zebra Press?');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(row(page, 'Zebra Press')).toBeVisible();

  await chooseFromMenu(page, 'Zebra Press', 'Delete');
  await dialog.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('No organizations match your search.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('No organizations match your search.')).toBeVisible();
});

test('clicking a heading sorts, and a refresh keeps the order', async ({ page }) => {
  await page.goto('/organizations');
  await expect(row(page, 'Atlas Ledger Finance')).toBeVisible();
  const ascending = await firstColumn(page);
  expect(ascending[0]).toBe('Atlas Ledger Finance');

  await page.getByRole('button', { name: 'Name' }).click();
  await expect.poll(() => firstColumn(page)).toEqual([...ascending].reverse());
  await page.reload();
  await expect.poll(() => firstColumn(page)).toEqual([...ascending].reverse());
});

test("an organization with contacts and deals can't be deleted, and the dialog lists them", async ({ page }) => {
  await page.goto('/organizations');
  await chooseFromMenu(page, 'Corvid Software', 'Delete');
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText(
    "Corvid Software can't be deleted while it has contacts or deals. Move or delete these first:",
  );
  await expect(dialog.getByRole('link', { name: 'Priya Raman' })).toHaveAttribute('href', /contacts/);
  await expect(dialog.locator('a[href^="/deals/"]').first()).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Delete' })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(row(page, 'Corvid Software')).toBeVisible();
});

test('closing a form puts the focus back where it was', async ({ page }) => {
  await page.goto('/organizations');
  await chooseFromMenu(page, 'Corvid Software', 'Edit');
  await expect(page.getByLabel('Name')).toHaveValue('Corvid Software');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Actions for Corvid Software' })).toBeFocused();
});

test('a form opens with the cursor in its first field', async ({ page }) => {
  await page.goto('/organizations');
  await page.getByRole('button', { name: 'Add organization' }).click();
  await expect(page.getByLabel('Name')).toBeFocused();
  await page.keyboard.type('Typed straight away');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeHidden();
  await search(page, 'Typed straight away');
  await expect(row(page, 'Typed straight away')).toBeVisible();
});
