import { expect, test } from '../fixtures';

test('the app opens on the dashboard, and every section can be reached', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();

  for (const section of ['Organizations', 'Contacts', 'Deals', 'Pipeline', 'Dashboard']) {
    await page.getByRole('navigation').getByRole('link', { name: section }).click();
    await expect(page.getByRole('heading', { level: 1, name: section })).toBeVisible();
  }
});

test('nothing is loaded from the internet', async ({ page, baseURL }) => {
  const elsewhere: string[] = [];
  page.on('request', (request) => {
    const { protocol, origin } = new URL(request.url());
    if (protocol.startsWith('http') && origin !== baseURL) elsewhere.push(request.url());
  });
  for (const path of ['/', '/organizations', '/contacts', '/deals', '/pipeline']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  await page.evaluate(() => document.fonts.ready);
  expect(elsewhere).toEqual([]);
  expect(await page.evaluate(() => document.fonts.check('16px "Instrument Sans Variable"'))).toBe(true);
});

test('an address that does not exist says so', async ({ page }) => {
  await page.goto('/nothing-here');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('every section has sample data', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('open')).toContainText('open across 30 deals');
  await expect(page.getByRole('region', { name: 'Overdue' }).getByRole('listitem')).toHaveCount(8);
  await expect(
    page.getByRole('region', { name: 'Recent activity' }).getByRole('listitem'),
  ).toHaveCount(10);
  await page.goto('/organizations');
  await expect(page.getByTestId('page-range')).toHaveText('1–25 of 25');
  await page.goto('/contacts');
  await expect(page.getByTestId('page-range')).toHaveText('1–25 of 80');
  await page.goto('/deals');
  await expect(page.getByTestId('page-range')).toHaveText('1–25 of 60');
  await page.goto('/pipeline');
  for (const stage of ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']) {
    const column = page.getByRole('region', { name: stage, exact: true });
    await expect(column.locator('[data-card]').first()).toBeVisible();
  }
});

test('saving still works after the browser goes offline', async ({ page }) => {
  await page.goto('/organizations');
  await expect(page.getByTestId('page-range')).toBeVisible();
  // Only tells the page it's offline. The app's own server is still there.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'onLine', { get: () => false });
    window.dispatchEvent(new Event('offline'));
  });
  await page.getByRole('button', { name: 'Add organization' }).click();
  await page.getByLabel('Name').fill('Aardvark Offline');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('link', { name: 'Aardvark Offline' })).toBeVisible();
});
