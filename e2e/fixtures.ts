import { test as base, expect } from '@playwright/test';
import { resetData } from './testApp';

interface Fixtures {
  /** Console messages this test expects, such as a request it makes fail on purpose. */
  expectedMessages: RegExp[];
  freshData: void;
  consoleCheck: void;
}

export const test = base.extend<Fixtures>({
  expectedMessages: async ({}, use) => use([]),

  freshData: [
    async ({}, use) => {
      resetData();
      await use();
    },
    { auto: true },
  ],

  // Fails the test if the page logs an error or a warning it didn't name.
  consoleCheck: [
    async ({ page, expectedMessages }, use) => {
      const problems: string[] = [];
      page.on('console', (message) => {
        if (['error', 'warning'].includes(message.type())) problems.push(message.text());
      });
      page.on('pageerror', (error) => problems.push(String(error)));
      await use();
      const surprises = problems.filter(
        (text) => !expectedMessages.some((expected) => expected.test(text)),
      );
      expect(surprises, 'errors or warnings in the browser console').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
