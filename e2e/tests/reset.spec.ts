import { chooseFromMenu, row, save } from '../app';
import { expect, test } from '../fixtures';
import { resetData } from '../testApp';

test('the reset command brings back the sample data while the app is running', async ({ page }) => {
  await page.goto('/organizations');
  await chooseFromMenu(page, 'Atlas Ledger Finance', 'Edit');
  await page.getByLabel('Name').fill('Changed name');
  await save(page);
  await page.reload();
  await expect(row(page, 'Changed name')).toBeVisible();

  resetData();
  await page.reload();
  await expect(row(page, 'Atlas Ledger Finance')).toBeVisible();
  await expect(row(page, 'Changed name')).toHaveCount(0);
});
