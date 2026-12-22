# Status

The MVP is built, following `docs/plan.md`. Two browser checks are left to do by hand, listed under Checks.

## Install (once)

1. Install Node.js 24 or later (26 is best) from <https://nodejs.org>. If you use nvm, run `nvm install` in the project folder instead: it reads the version from `.nvmrc`.
2. Install uv by following <https://docs.astral.sh/uv/getting-started/installation/>.
3. Open a terminal in this folder and run:

   ```bash
   npm install
   ```

   ```bash
   uv sync
   ```

These steps need the internet. After them, the app doesn't.

## Run

```bash
npm run dev
```

Wait for "Accountable is ready", then open <http://localhost:5173>. Press Ctrl+C in the terminal to stop it.

## Test

Once, to download the Firefox and WebKit test browsers (Google Chrome must be installed too, and Microsoft Edge is used if it's there):

```bash
npx playwright install firefox webkit
```

Then, whenever you like. The tests use their own database and never touch your data:

```bash
npm test
```

## Reset the data

```bash
npm run seed
```

It asks first, then replaces everything with the sample data. It's safe while the app is running: refresh the page afterwards.

## Done

- **Intent refined** (`docs/intent.md`): added the deletion rules, required fields, the usual probability for each stage, deal activities showing on the main contact's timeline, the 12-month dashboard period, the scale target, the one-time install steps and the reset confirmation.
- **Agent instructions clarified** (`AGENTS.md`): `STATUS.md` is updated after every piece of work, docs changes included, and before committing.
- **Spec written** (`docs/spec.md`): requirements (R1 to R40, each tied to a success criterion) and the design: architecture, data model, API, frontend libraries and screens, brand tokens, sample data, tests and build order. It opens with 14 concerns, each with an answer; all were confirmed as proposed.
- **Browser support added** (`intent.md`, `TECH_STACK.md`, `spec.md`): it must work in current Chrome, Edge, Brave, Firefox and Safari. The spec adds R41, a browser-support section, end-to-end tests in Chrome, Edge, Firefox and WebKit, and a manual check in each browser.
- **Mockups made** (`docs/mockups/`): three design directions for the dashboard and the pipeline, each a self-contained HTML file with a full-page screenshot beside it. A has a Midnight sidebar and a classic grid of panels. B has a top navigation bar and a large revenue chart. C has a slim icon rail and a dark hero panel. They use the same sample data and follow the spec and the brand. Mockup D, made after review, mixes them: C's dashboard, and C's pipeline layout (dark totals strip, Add deal button, new-deal form in a column, Won and Lost as short lists) with B's cards (contact initials, larger value, probability bar). D is the chosen direction.
- **Spec follows mockup D** (`spec.md`): the layout (icon rail), the pipeline (totals strip, B-style cards, Won and Lost as short lists that accept drops, an add form at the top of each open column with a close date) and the dashboard (Midnight top panel, funnel shape, grouped follow-ups) now match D, and the spec names D as the reference mockup. Fonts and color tokens were adjusted to match, including a `--lost` color.
- **Plan written** (`docs/plan.md`): the files to create, nine phases of work, the risks, and the unit, end-to-end and manual checks. It lists seven gaps found in the spec. Their answers were agreed and are now in `docs/spec.md` as Concerns 15 to 21, with a new requirement, R42, for the board's filter.
- **Traceability matrix made** (the last section of `docs/plan.md`): shows the phase and the tests for all 42 requirements, 21 concerns and 8 success criteria, and checks the order of the phases. Making it found steps and tests missing from `docs/plan.md`, which were added. `docs/spec.md` gained a stage filter on the Deals table and expected revenue on the Won and Lost lists.
- **Architect review of the plan** (`docs/plan.md`, `docs/spec.md`): a subagent found 28 issues, and the documents were changed for them. The main ones: tests can't touch the real data, an interrupted first start recovers, the app keeps working when the network drops, quick drags don't undo each other, and a reopened deal gets its old close date back.
- **Code organised around the business** (`docs/spec.md`, `docs/plan.md`): one business area, `sales`, with six modules that match in the backend and frontend, a short list of the words used in sales, and four rules that keep modules tidy. New areas, such as accounting, go beside `sales`. Playwright moved to the root `package.json`, so `e2e/` is no longer a workspace.
- **Phase 1, setup:** `npm run dev`, `npm test`, the brand's fonts and colors, the icon rail and the five empty sections. `uv run` starts with the network off and needs no extra option for it.
- **Phase 2, database and sample data:** the four tables, the sample data, creating and filling a new database at start-up, and `npm run seed`.
- **Phase 3, organizations:** the API, list page, record page, form and delete rules, with the shared table, side panel and delete dialog that contacts and deals reuse. With 5,000 organizations, searching and sorting take about 10 ms.
- **Phase 4, contacts:** the API, list page with its status filter, record page, form and rules, and the searchable picker.
- **Phase 5, deals:** the stage, date and place-in-column rules, the API, list page with its stage filter, record page and form, and the date picker.
- **Phase 6, activities and timelines:** logging, editing and deleting activities, follow-ups with a checkbox, and the timelines on contact and deal pages.
- **Phase 7, pipeline:** the board with its totals strip, dragging (saved one move at a time, with only a failed move undone), quick-add, filter, and the Won and Lost lists. The drag library was tried first with 2,500 cards in Chrome, Firefox and WebKit: `@dnd-kit/core` works in all three, and columns show 50 cards at first, with "Show more". With 5,000 deals the board loads in about 25 ms and a move saves in under 10 ms.
- **Phase 8, dashboard:** the top panel with the revenue line chart, the sales funnel, deals won by month, follow-ups with checkboxes, recent activity, and "Log activity" and "Add deal". With 5,000 of each record it loads in about 16 ms.
- **Phase 9, finish:** the checks below, and `docs/spec.md` brought in line with what was built.
- **Review policy added** (`docs/REVIEW.md`): what every change is checked for before it merges, and what counts as Important or a nit.
- **First review against that policy:** three Important findings, all fixed. Giving a finished follow-up a new date now makes it not done, so it shows on the dashboard again. The backend only answers requests addressed to `localhost` or `127.0.0.1`, so another website can't reach the data. This file now mentions the review policy. Three nits are left, listed under Next.

## Checks on 19 Dec 2026

All done by the coding agent, on a Mac. Windows and Linux haven't been tried.

- **Tests:** `npm test` passes: 209 backend, 86 frontend, and 200 in the browser (50 tests in each of Chrome 159, Edge 159, and Playwright's Firefox 162 and WebKit 27.2). Each suite was broken on purpose, and `npm test` failed each time. It also fails if a `test.only` is left in, as that would skip other tests. `AGENTS.md` now says to run it after every code change.
- **Clean copy:** installed with the steps above, then run with the internet blocked. It started, and the full run below worked.
- **Full run:** add an organization, a contact and a deal, log an activity, drag the deal to Won and see it on the dashboard, in Chrome 159 and Brave 159. No console errors or warnings. The changes were still there after a restart. It was driven by a script, with screenshots looked at.
- **Used by hand, step by step:** the agent worked through the app in the Claude desktop app's browser with clicks, typing and drags, looking at the screen as it went. It covered every screen, adding, editing and deleting, the pickers and calendar, follow-ups, dragging cards (including to Won and back), quick-add, filters, sorting and paging. Pressing Escape during a drag was left to the tests. No console errors. It found and fixed:
  - Forms opened with the cursor on no field, or on Close. It now starts in the first field.
  - Sorting the Deals table could change the heading's height, so a second click in the same spot opened a deal. Headings now stay put.
  - In the Deals table, the Late badge made its row taller, and at 1024px long words in names were split. Both fixed.
- **Found by the user:** a card dragged from lower down its column was drawn near the top of the column, not under the pointer. Fixed, with a test that measures where the lifted card is.
- **Speed:** with 5,000 of each record, changing page, sorting, searching and opening each section took under half a second in Chrome, Firefox and WebKit.
- **The look:** the dashboard and pipeline compared with mockup D at 1440px, 1280px and 1024px, side by side in Playwright screenshots. Sizes, weights, spacing, icons, the charts, the funnel, the deal cards, the new-deal form and the dragged card were changed to match. Kept different because the spec says so, or so it's easier to read: no search box or "View all" on the dashboard, stage names and values under the pipeline's bar, full amounts, expected revenue on Won and Lost, and outlines on form fields. All text has a contrast of at least 4.5:1.

**Still to do by hand:** open every screen and try the main actions in Safari 27 and the ordinary Firefox 162. The agent can't drive those two, only the test versions of their engines. Previous browser versions haven't been tried.

To try the app with 5,000 of each record, without touching your data, make the large database and start the app on it (on Windows, set `ACCOUNTABLE_DB` first):

```bash
npm run seed -- --large
```

```bash
ACCOUNTABLE_DB=data/large.db npm run dev
```

## Next

- The two browser checks above.
- Three nits from the review: an activity logged in the same minute as a stage change can be listed below it; a deal or contact form doesn't say which field is wrong when the backend refuses the organization or main contact; and the API gives a 500 error for an activity dated in year 1 or 9999 with a time zone.
