import { choose, dealsAt, pickDate, save } from '../app';
import { expect, test } from '../fixtures';

test('an activity logged on a deal shows on both timelines, and can be edited and deleted', async ({ page }) => {
  const [deal] = await dealsAt(page, 'qualified');
  await page.goto(`/deals/${deal.id}`);
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const newest = timeline.getByRole('listitem').first();

  await page.getByRole('button', { name: 'Log activity' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Enter a description')).toBeVisible();
  await choose(page, 'Type', 'Call');
  await page.getByLabel('Description').fill('Asked about delivery');
  const due = await pickDate(page, 'Follow-up date', 5);
  await save(page);
  await expect(newest).toContainText('Asked about delivery');
  await expect(newest).toContainText('Today');
  await expect(newest).toContainText(`Follow up ${due}`);

  // The main contact's timeline has it too, newest first, labelled with the deal.
  await page.getByRole('link', { name: deal.main_contact_name }).click();
  await expect(page.getByRole('heading', { level: 1, name: deal.main_contact_name })).toBeVisible();
  await expect(newest).toContainText('Asked about delivery');
  await expect(newest.getByRole('link', { name: deal.name })).toBeVisible();

  // Mark the follow-up done, and not done after all.
  const done = page.getByRole('checkbox', { name: 'Follow-up done: Asked about delivery' });
  await done.click();
  await expect(done).toBeChecked();
  await page.reload();
  await expect(done).toBeChecked();
  await done.click();
  await expect(done).not.toBeChecked();

  // Moved to last year, it's no longer the newest.
  await page.getByRole('button', { name: 'Actions for Asked about delivery' }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await page.getByLabel('Description').fill('Asked about delivery times');
  await page.getByRole('textbox', { name: 'Time' }).fill('25:00');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Enter a time like 14:05')).toBeVisible();
  await page.getByRole('textbox', { name: 'Time' }).fill('9:15');
  await pickDate(page, 'Date', -200);
  await save(page);
  await page.reload();
  await expect(timeline.getByRole('listitem').last()).toContainText('Asked about delivery times');

  await page.getByRole('button', { name: 'Actions for Asked about delivery times' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(page.getByRole('alertdialog')).toContainText('Delete this call?');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(timeline.getByText('Asked about delivery times')).toHaveCount(0);
  await page.reload();
  await expect(timeline.getByRole('listitem').first()).toBeVisible();
  await expect(timeline.getByText('Asked about delivery times')).toHaveCount(0);
});

test("a stage change adds an entry to the deal's timeline only", async ({ page }) => {
  const [deal] = await dealsAt(page, 'proposal');
  await page.goto(`/deals/${deal.id}`);
  const newest = page.getByRole('region', { name: 'Timeline' }).getByRole('listitem').first();
  await choose(page, 'Stage', 'Negotiation');
  await expect(newest).toContainText('Moved from Proposal to Negotiation');
  await expect(newest).toContainText('Today');
  await expect(newest.getByRole('button')).toHaveCount(0);

  await page.getByRole('link', { name: deal.main_contact_name }).click();
  await expect(page.getByRole('heading', { level: 1, name: deal.main_contact_name })).toBeVisible();
  await expect(newest).toBeVisible();
  await expect(page.getByText('Moved from Proposal to Negotiation')).toHaveCount(0);
});

test('an activity can be logged on a contact', async ({ page }) => {
  await page.goto('/contacts/2');
  await page.getByRole('button', { name: 'Log activity' }).click();
  await page.getByLabel('Description').fill('Met at the trade fair');
  await save(page);
  const newest = page.getByRole('region', { name: 'Timeline' }).getByRole('listitem').first();
  await expect(newest).toContainText('Met at the trade fair');
  await expect(newest.getByRole('link')).toHaveCount(0);
});
