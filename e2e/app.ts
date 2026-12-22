import { expect, type Locator, type Page } from '@playwright/test';

/** A row of the table, by the record's name. */
export function row(page: Page, name: string): Locator {
  return page.getByRole('row').filter({ has: page.getByRole('link', { name, exact: true }) });
}

export async function search(page: Page, text: string): Promise<void> {
  await page.getByRole('searchbox').fill(text);
  // The search has run once it's in the address.
  await expect(page).toHaveURL(
    (url) => (url.searchParams.get('q') ?? '') === text,
  );
}

export async function chooseFromMenu(page: Page, name: string, action: 'Edit' | 'Delete') {
  await page.getByRole('button', { name: `Actions for ${name}`, exact: true }).click();
  await page.getByRole('menuitem', { name: action }).click();
}

/** The names in the first column, in order. */
export function firstColumn(page: Page): Promise<string[]> {
  return page.locator('tbody tr td:first-child').allInnerTexts();
}

export async function save(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

/** Types in a searchable picker and chooses the match. */
export async function pick(page: Page, label: string, name: string): Promise<void> {
  await page.getByRole('combobox', { name: label }).fill(name);
  await page.getByRole('option', { name }).first().click();
}

/** Chooses from an ordinary select box. */
export async function choose(page: Page, label: string, option: string): Promise<void> {
  await page.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

/** Chooses a day in a date field, given as days from today. */
export async function pickDate(page: Page, label: string, daysFromToday: number): Promise<string> {
  const day = new Date();
  day.setDate(day.getDate() + daysFromToday);
  const month = day.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  await page.getByRole('button', { name: new RegExp(`^${label}`) }).click();
  const calendar = page.getByRole('grid');
  while ((await calendar.getAttribute('aria-label')) !== month) {
    const isLater = daysFromToday > 0;
    await page.getByRole('button', { name: isLater ? /Next Month/i : /Previous Month/i }).click();
  }
  const name = day.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  await calendar.getByRole('button', { name: new RegExp(`${name}(st|nd|rd|th),`) }).click();
  return `${day.getDate()} ${day.toLocaleDateString('en-US', { month: 'short' })} ${day.getFullYear()}`;
}

/** Reads something straight from the app's API. */
export async function fromApi<T>(page: Page, path: string): Promise<T> {
  const response = await page.request.get(`/api${path}`);
  expect(response.ok()).toBe(true);
  return response.json();
}

export interface ApiDeal {
  id: number;
  name: string;
  stage: string;
  value: number;
  probability: number;
  close_date: string;
  expected_close_date: string | null;
  is_late: boolean;
  organization_id: number;
  organization_name: string;
  main_contact_id: number;
  main_contact_name: string;
}

/** The deals of one stage, as the API gives them. */
export async function dealsAt(page: Page, stage: string): Promise<ApiDeal[]> {
  return (await fromApi<{ items: ApiDeal[] }>(page, `/deals?stage=${stage}`)).items;
}
