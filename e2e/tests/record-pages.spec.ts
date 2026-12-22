import { choose, dealsAt, pick, pickDate, row, save } from '../app';
import { expect, test } from '../fixtures';

test("an organization's page shows its contacts and deals", async ({ page }) => {
  await page.goto('/organizations');
  await row(page, 'Corvid Software').getByText('Software', { exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Corvid Software' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Contacts' }).getByRole('listitem')).toHaveCount(4);
  await expect(page.getByRole('region', { name: 'Contacts' })).toContainText('Priya Raman');
  await expect(page.getByRole('region', { name: 'Deals' }).getByRole('listitem').first()).toContainText('USD');
});

test("a contact's page links to their organization and deals", async ({ page }) => {
  await page.goto('/organizations/1');
  await page.getByRole('link', { name: 'Priya Raman' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Priya Raman' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Deals' }).getByRole('listitem').first()).toContainText('USD');
  await page.getByRole('link', { name: 'Corvid Software' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Corvid Software' })).toBeVisible();
});

test('"Add contact" on an organization starts with it filled in', async ({ page }) => {
  await page.goto('/organizations/1');
  await page.getByRole('button', { name: 'Add contact' }).click();
  await expect(page.getByRole('combobox', { name: 'Organization' })).toHaveValue('Corvid Software');
  await page.getByLabel('Name').fill('Amy Added');
  await save(page);
  await expect(page.getByRole('region', { name: 'Contacts' })).toContainText('Amy Added');
});

test('"Add deal" on an organization starts with it filled in', async ({ page }) => {
  await page.goto('/organizations/1');
  await page.getByRole('button', { name: 'Add deal' }).click();
  await expect(page.getByRole('combobox', { name: 'Organization' })).toHaveValue('Corvid Software');
  await page.getByLabel('Name').fill('Extra seats');
  await pick(page, 'Main contact', 'Priya Raman');
  await page.getByLabel('Value (USD)').fill('900');
  await pickDate(page, 'Close date', 3);
  await save(page);
  await page.getByRole('link', { name: 'Extra seats' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Extra seats' })).toBeVisible();

  await page.getByRole('link', { name: 'Priya Raman' }).click();
  await expect(page.getByRole('region', { name: 'Deals' })).toContainText('Extra seats');
});

test("the stage can be changed on a deal's page", async ({ page }) => {
  const [deal] = await dealsAt(page, 'qualified');
  await page.goto(`/deals/${deal.id}`);
  await choose(page, 'Stage', 'Negotiation');
  await expect(page.locator('header')).toContainText('60%');
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Stage' })).toHaveText('Negotiation');
  await expect(page.locator('header')).toContainText('60%');
});

test.describe('a record that does not exist', () => {
  test.use({ expectedMessages: [/404/] });

  test('says so', async ({ page }) => {
    await page.goto('/deals/99999');
    await expect(page.getByRole('heading', { name: 'Deal not found' })).toBeVisible();
  });
});
