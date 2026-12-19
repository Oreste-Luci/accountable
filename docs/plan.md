# Plan: building the Accountable MVP

This plan says how to build what `docs/intent.md` and `docs/spec.md` describe. It's written so that a fresh session can build from it. Read both of those first, along with `docs/TECH_STACK.md`, the brand skill, and mockup D in `docs/mockups/`. R numbers are requirements in the spec, and SC numbers are success criteria in the intent.

No code exists yet, so almost every file below is new.

## Files that change

The code is organised by business area, as the spec's "Code structure" explains. Read that section before creating any file.

### Repo root

| File | What it's for |
|---|---|
| `package.json`, `package-lock.json` (new) | `frontend` as an npm workspace; Playwright; scripts `dev`, `test`, `seed`; the Node version needed (24 or later) |
| `pyproject.toml`, `uv.lock`, `.python-version` (new) | Python 3.12, the backend's libraries, pytest settings |
| `.gitignore` (edit) | Add `data/`. Database files are already ignored by extension |

### Backend, `backend/app/`

| File | What it's for |
|---|---|
| `main.py` | The FastAPI app; creates and fills a new database |
| `reset.py` | The reset command and its question |
| `shared/database.py` | The connection, foreign keys, WAL mode and write lock |
| `shared/clock.py` | The one place that says what "today" and "now" are, so tests can set them |
| `shared/listing.py` | Search, sort and pagination for any table |
| `shared/errors.py` | The "blocked" error, with its list of what's in the way |
| `sales/tables.py` | The four tables and their indexes |
| `sales/sample_data.py` | The sample data, and the 5,000-record data for speed checks |
| `sales/organizations/` | `routes.py`, `schemas.py`, `service.py` |
| `sales/contacts/` | `routes.py`, `schemas.py`, `service.py` |
| `sales/deals/` | `routes.py`, `schemas.py`, `service.py`, and `rules.py` for probability, close date, late, expected revenue and furthest stage |
| `sales/activities/` | `routes.py`, `schemas.py`, `service.py`, including timelines and follow-ups |
| `sales/pipeline/` | `routes.py`, `schemas.py`, `service.py`. Only reads: the board and its totals |
| `sales/dashboard/` | `routes.py`, `schemas.py`, `service.py`. Only reads: the dashboard's figures |

The tests are in `backend/tests/`, with `conftest.py` and the files listed under Proof.

### Frontend, `frontend/`

| File | What it's for |
|---|---|
| `package.json`, `index.html`, `tsconfig.json`, `vite.config.ts` | Setup, the `/api` proxy and Vitest |
| `src/app/` | Start-up, routes, icon rail, not-found page |
| `src/shared/` | API calls, money and date formatting |
| `src/shared/styles/` | Brand tokens, fonts, global CSS |
| `src/shared/ui/` | Page header, panel, button, badge, dialog, side panel, searchable picker, date picker, `DataTable`, `DeleteDialog` |
| `src/sales/organizations/` | List page, record page, form |
| `src/sales/contacts/` | List page, record page, form |
| `src/sales/deals/` | List page, record page, form, stage names and colors |
| `src/sales/activities/` | Form and timeline |
| `src/sales/pipeline/` | Totals strip, board, column, card, closed list, quick-add form, board calculations |
| `src/sales/dashboard/` | Top panel, charts, funnel, follow-ups, recent activity |

Each sales module also has an `api.ts`, with its queries and saves. Unit tests sit beside the file they test, as `*.test.ts` or `*.test.tsx`.

### End-to-end tests, `e2e/`

| File | What it's for |
|---|---|
| `playwright.config.ts` | The four browsers, and starting the app with its own ports and database |
| `fixtures.ts` | Resets the data before each test, and fails a test on any console error or warning |
| `tests/` | The files listed under Proof |

### Docs

| File | Change |
|---|---|
| `docs/STATUS.md` | Updated at the end of every phase. Phase 1 adds the install steps and how to run the app |
| `docs/spec.md` | Already updated for the gaps listed under Risks. Updated again if the build changes anything |
| `README.md`, `docs/mockups/`, `course/` | Not touched |

## Order of work

Each phase leaves the app working. A phase is finished when its tests pass, its screens have been looked at in a browser, and `docs/STATUS.md` is up to date. Before closing a phase, check that its code follows the structure rules in the spec. Then it's a good point to commit.

Tests are written in the same phase as the feature, including the end-to-end ones, because finding a problem early costs less.

The Traceability section at the end shows where each requirement is built and tested. "Completes" below means the last part of that requirement is built in that phase.

Look up each library's current documentation in Context7 before using it.

### Phase 1: Setup

1. Switch to Node 26 (see Risks).
2. Create the root scripts, the uv project and the Vite app, with a health check that the page calls through the proxy. Use fixed ports, stop both processes if either fails, and print the address once both are ready.
   - Set TanStack Query to work offline (`networkMode: 'always'`).
   - Check that `uv run` starts with the network off, and find out whether it needs an extra option for that.
3. Add the brand tokens, the bundled fonts, the icon rail, the page header and empty pages for all five sections. Check the contrast of every text and badge color here, before anything uses them.
4. Wire pytest, Vitest and Playwright into `npm test`, with one small test in each, the four browsers set up, and every page failing its test on a console error or warning. A test that expects a failed request has to name it.
   - The tests start their own servers, never reuse a running one, and stop if the health check doesn't report the test database.
5. Write the one-time install steps in `docs/STATUS.md`.

**Done when:** `npm run dev` opens the app, every section can be reached, and `npm test` passes. Completes R1, R2 and R40. Starts R39 and R41, which every later phase keeps to.

### Phase 2: Database and sample data

1. Create the four tables in the sales area with their rules and indexes, and the way that writes take their lock.
2. Write the sample data: a fixed random seed, with dates set relative to today, including created dates and stage histories for the funnel.
3. Create and fill a new database at start-up in one transaction, and write the reset command with its question and `--yes`. The end-to-end tests now reset the data before each test, and refuse to reset anything but the test database.
4. Add a way to fill a separate database with 5,000 of each record, for the speed checks. It never touches the real one.

**Done when:** the backend tests show that a new database is filled, an interrupted start recovers, and the reset works. There are no screens for the data yet, so the browser tests for this come in Phase 3. Completes R3. Starts R4 and R5.

### Phase 3: Organizations

Organizations come first because they have the fewest rules. This phase builds the parts that contacts and deals reuse.

1. API: list, create, read, update, delete, delete-check and the short list for pickers.
2. Shared parts: `DataTable`, side panel, form fields, `DeleteDialog`, error messages.
3. The list page and the record page. The record page shows the sample contacts and deals already in the database.
4. Try the table with 5,000 organizations, since contacts and deals reuse the same code.
5. The end-to-end test for the reset, now that there's something to change. From here on, `start.spec.ts` also grows with each section.

**Done when:** an organization can be added, found, sorted, edited and deleted, and a blocked delete lists what's in the way. In the blocked-delete list, contacts and deals become links once their pages exist, in Phases 4 and 5. Completes R4, R5 and R11. Starts R6, R7, R8, R16, R17, R20 and R21.

### Phase 4: Contacts

1. API, including the status filter, the blocked organization change, the blocked delete, the delete that takes its activities with it, and the short list for pickers.
2. The searchable picker, for organizations.
3. The list page with its filter, and the record page without its timeline.
4. "Add contact" on the organization page.

**Done when:** every contact rule holds, in the app and when calling the API directly. Completes R9, R12, R15 and R18. Starts R19 and R22, and adds contacts to R6, R7, R8, R16, R17, R20 and R21.

### Phase 5: Deals

1. The deal rules and the stage change, including where the deal goes in its new column. A stage change asks `activities` to add its entry, so that one function is written here too. It comes before any screen, because the form, the deal page and the board all use it.
2. API, including the main-contact rule, the late flag, the usual probabilities and the move request, which the deal page's stage control uses.
3. The contact picker, limited to the chosen organization, and the date picker.
4. The list page with a stage filter (the board's "See all won deals" link needs it), the record page without its timeline, and "Add deal" on the organization page.

**Done when:** a stage change from the form or the deal page sets the probability, the close date and the timeline entry in one go. Completes R6, R7, R8, R10, R13, R14, R17, R19, R20 and R21. Starts R23, R27 and R29, and adds deals to R16.

### Phase 6: Activities and timelines

1. API to log, edit, delete and mark follow-ups done.
2. The activity form and the `Timeline` component.
3. Timelines on the contact and deal pages.

**Done when:** an activity logged on a deal also shows on its main contact's page, and a stage change shows on the deal's page only. Completes R16, R22, R23, R26 and R27. Starts R24 and R25.

### Phase 7: Pipeline

1. First, a short trial of the drag-and-drop library in Chrome, Firefox and WebKit, with about 2,500 cards, a board that scrolls sideways, and cards that can be clicked as well as dragged. Settle the library, and whether a column needs "Show more", before building the board.
2. API for the board.
3. The totals strip, columns, cards, and the Won and Lost lists.
4. Dragging, with figures that change at once and go back if the save fails. Saves run one at a time, in order.
5. The quick-add form in each open column, and the page's own "Add deal" button.
6. The filter box.
7. Try the board with 5,000 deals.

**Done when:** a card stays where it was dropped after a refresh, in all four test browsers. Completes R28 to R32, and R42.

### Phase 8: Dashboard

1. API: every figure in one response.
2. The top panel with the line chart, the funnel and the bar chart.
3. Follow-ups with checkboxes and the count of later ones, and recent activity.
4. "Log activity" with its picker for the contact or deal, and "Add deal".

**Done when:** the figures match a data set worked out by hand, and the page stands up next to mockup D. Completes R24, R25 and R33 to R38.

### Phase 9: Finish

1. Try every table and the board again with 5,000 of each record (R6).
2. Install and run from a clean copy of the repo, then run it with the network off (R1, R2).
3. Check the contrast of text and badges on every finished screen.
4. Do the full manual run described under Proof, and fix what it finds (R39, R41, SC8).
5. Bring `docs/STATUS.md` and `docs/spec.md` in line with what was built.

## Risks

### Gaps found in the spec

These came up while planning. All seven answers were agreed on 19 Dec 2026 and are now in the spec, as Concerns 15 to 21.

1. **Moving a card by its number in the column can put it in the wrong place.** The board hides older Won and Lost deals, so the third card on screen may not be third in the column. *Answer:* the app sends "place it after this deal" instead of a number. The move request becomes `{stage, after_id}`, with no `after_id` meaning the top. (This first said "before". The architect review showed that still goes wrong below the last card on screen.)
2. **Some follow-ups have no group.** The dashboard's groups are Overdue, Tomorrow, Next week and Later, so one due today or later this week fits nowhere. *Answer:* Overdue, Today, Tomorrow, This week, Next week and Later, leaving out any that are empty.
3. **The funnel has no time period.** The mockup says "last 12 months" but the spec gives none. *Answer:* count deals created in the last 12 months. This needs sample deals with realistic created dates. A deal that was won and then reopened or lost counts up to Negotiation, not Won.
4. **The mockup shows things the spec doesn't define.** *Answer:*
   - Dashboard search box: left out, since nothing says what it would search.
   - "Log activity" on the dashboard: kept, with a picker for the contact or deal.
   - "View all" beside recent activity: left out, since there's no page for it.
   - Initials at the bottom of the rail: left out, since the app has no user accounts.
   - "Filter deals" on the board: kept. It hides cards that don't match, and the totals stay the same.
5. **A stage changed from a form has no place in the new column.** *Answer:* it goes to the top.
6. **Small white text on Cerulean.** The mockup's totals strip has it, which goes against Concern 5. *Answer:* put the stage names and values under the bar.
7. **Rounding expected revenue.** Rounding each deal and then adding gives a different total from adding and then rounding. *Answer:* add first and round once, the same way in the backend and on the board. Column figures can then differ from the board total by a dollar or two.

### Things that could go wrong

| Risk | What we do about it |
|---|---|
| **Previous browser versions.** R41 asks for the current and previous versions, but the tests and the checks by hand only use the versions installed now | Stick to features that both versions support, and say in `docs/STATUS.md` which versions were tried |
| **Node version.** This computer uses Node 22 by default, and the project needs 24 or later. Node 26 is installed but not active | Run `nvm use 26` before Phase 1. The scripts stop with a clear message on an older version |
| **Drag and drop.** dnd-kit's documentation now leads with a newer package, `@dnd-kit/react`, so older examples may not apply. Dragging is also the hardest part to test in four browsers | The trial at the start of Phase 7. If dnd-kit isn't reliable, the fallback is `@hello-pangea/dnd`, and the spec is updated. Its support for nested scrolling is limited, so the trial must include the board's sideways scroll |
| **A slow board.** It shows every open deal, which could be thousands of cards | Measure it in the trial that opens Phase 7. If it's slow, show the first 50 cards in each column with a "Show more" button. Totals still cover every deal, and cards still stay where they're dropped, because a move names the card above |
| **Dates off by a day.** Browsers can read a plain date as midnight UTC, which shows as the day before in the Americas | One function reads and formats dates, tested in several time zones. The backend gets "today" only from `clock.py` |
| **Resetting while the app runs.** On Windows, a database file in use can't be deleted | The reset empties and refills the tables in one step, and never deletes the file |
| **Accented letters.** SQLite ignores case only for plain English letters, so "é" may not find "É" | Accepted for the MVP. Characters such as `%` and `_` are treated as ordinary text |
| **End-to-end tests interfering with each other.** Four browsers sharing one database would change each other's data | Tests run one at a time, with a reset before each. They use ports 5174 and 8001, so they can run beside `npm run dev` |
| **Tests touching the real data.** A reset aimed at the wrong database would wipe it | Fixed ports, servers that are never reused, and a test reset that refuses any database but its own. Built in Phases 1 and 2, before there's real data to lose |
| **Slow test runs.** The end-to-end tests run once for each of four browsers | Use one browser while building, and all four at the end of each phase. `npm test` always runs all four |
| **`npm run seed -- --yes` on Windows.** Some versions of PowerShell drop the `--` | The tests call the Python command directly. Try it on Windows if one is available |
| **No Windows or Linux computer here.** R1 asks for all three | Use only commands that work on all of them, and say in `docs/STATUS.md` which ones were really tried |
| **Offline use.** The first run of `uv` downloads Python and the libraries | The install steps do all the downloading. Phase 1 checks that the app starts with the network off, and Phase 9 checks it again |
| **Rules leaking out of their module.** Once a page or a query works out "late" or "expected revenue" its own way, the figures start to disagree | Deal rules live in `sales/deals/rules.py`, and the review at the end of each phase checks the four rules under "Code structure" in the spec |
| **Changing the tables later.** The MVP has no way to upgrade an existing database | Fine while the data is only sample data. It needs solving before a later version changes the tables |

## Proof

`npm test` runs everything in the first three lists, and fails if any test fails or any page logs an error or warning.

### Backend unit tests (pytest)

| File | What it proves |
|---|---|
| `test_database.py` | A new database is created and filled; one interrupted halfway is filled on the next start; an existing one is left alone, even if every record was deleted; changes are still there after closing and reopening the app; two writes at the same time don't mix; an activity must belong to a contact or a deal, never both (R3, R5) |
| `test_seed.py` | Every stage, status and industry is there, with late deals, overdue follow-ups and follow-ups due soon; every deal's contact works at its organization, and has a created date and a stage history that fits its stage; two runs on the same day match; the reset stops on "no", goes ahead on "yes", skips the question with `--yes`, and works with no database. Also run with the date set to 1 January, 29 February, a Sunday and a Monday (R3, R4) |
| `test_organizations.py` | Create, read, update; name required; search in each field, ignoring case; sorting both ways, ignoring capitals, with no row repeated or skipped between pages; a page past the end; pages of 25; delete blocked by contacts or deals, with the list; the short list for pickers (R6 to R8, R11, R17, R20) |
| `test_contacts.py` | Required fields, email format, default status; filter together with search; organization change blocked; delete blocked by deals; deleting removes its activities; the picker's short list is limited to one organization (R6 to R9, R12, R15, R18 to R20) |
| `test_deals.py` | Required fields; the main contact must work at the organization; limits on value and probability; no future close date when won or lost; late yesterday but not today, and never when won or lost; the stage filter and stage order; the short list for pickers; deleting removes its activities and stage entries (R6 to R8, R10, R13, R19, R20) |
| `test_stages.py` | Each stage's usual probability; a probability set by hand is kept until the stage changes; both changed together, including typing the same number again; close date on Won and Lost, or the date typed in the same save; the old date comes back on reopening, also after Won then Lost, but not if it was edited; one timeline entry per change; a move within a column changes only the place; a deal added straight to Won; nothing is saved if a step fails (R14, R27) |
| `test_positions.py` | Moving up, down, to the top, to the end, into an empty column and into a column with hidden deals; a stage changed from a form, and a new deal, go to the top; moving after a deal that has gone is refused; two moves at once; both columns stay numbered without gaps (R29, R31, R32) |
| `test_activities.py` | Log, edit, delete; description required; follow-up done and not done; stage entries can't be edited or deleted (R24, R25) |
| `test_timeline.py` | Newest first; deal activities on the main contact's timeline, without stage entries; they follow the deal when its main contact changes (R26) |
| `test_pipeline.py` | Cards in order; totals for the board and each column, with the same rounding case as the frontend (USD 12,345 at 10% is USD 1,235); the 90-day limit on Won and Lost (R28, R30, R32) |
| `test_dashboard.py` | Every figure against a small data set worked out by hand: 12 months including empty ones, the edges of the first and last month, the funnel with deals that moved back, were lost, reopened, won then lost, or were added as lost, the 14-day limit on follow-ups and the count of later ones, the 10 newest activities, and an empty database (R33 to R38) |

### Frontend unit tests (Vitest)

| File | What it proves |
|---|---|
| `shared/format.test.ts` | Money as `USD 12,500`; dates don't shift in time zones on either side of UTC; "Today 14:05" |
| `sales/deals/stages.test.ts` | Every stage has its name, color and usual probability, matching the backend |
| `sales/pipeline/board.test.ts` | Moving a card updates both columns and the totals; moving into and out of Won and Lost; undoing one failed move out of several; rounding, with the same case as the backend; placing a card while others are hidden (R29, R30, R32) |
| `sales/validation.test.ts` | Each form's required fields, limits and plain-English messages (R11 to R13, R24) |
| `sales/dashboard/followUps.test.ts` | Each follow-up lands in the right group, including at the end of a week (R37) |
| `shared/ui/DataTable.test.tsx` | Sorting, paging, and the messages for an empty table and an empty search (R6, R7) |
| `shared/ui/DeleteDialog.test.tsx` | The blocked message with its list and "and 12 more"; the count of activities that will go (R16 to R19) |
| `sales/deals/DealForm.test.tsx` | Changing the organization clears the main contact; changing the stage updates the probability (R13, R14) |

### End-to-end tests (Playwright)

Each runs in Chrome, Edge (where installed), Firefox and WebKit.

| File | What it proves | SC |
|---|---|---|
| `start.spec.ts` | The app opens on the dashboard; every section has sample data (added section by section); nothing is loaded from the internet; saving still works after the browser reports it's offline | 1 |
| `organizations.spec.ts` | Add, search, sort, edit, delete, each still right after a refresh; a blocked delete lists its contacts and deals | 2 |
| `contacts.spec.ts` | The same, plus the status filter, a blocked delete and a blocked organization change | 2, 3 |
| `deals.spec.ts` | The same, plus the contact picker, the stage filter, the late badge and a delete that removes activities | 2, 4 |
| `record-pages.spec.ts` | Each record's page shows its linked records, and the links work; "Add contact" and "Add deal" start with the organization filled in; the stage can be changed on the deal page | 3 |
| `reset.spec.ts` | After a change, the reset command brings back the sample data while the app is running | 2 |
| `pipeline.spec.ts` | Drag to another column, within a column, to Won, and back from Won with its old close date; the place, stage and probability are right after a refresh and in the Deals table; totals change before the save finishes; a failed save puts the card back; quick-add puts a deal at the top; "See all won deals" opens the Deals table showing only those; late cards stand out; the filter hides cards but leaves the totals alone, and a card dropped below the last match is still right below it once the filter is cleared; two quick drags hold with slow saves, and when the first one fails; clicking a card opens its deal | 4 |
| `activities.spec.ts` | Log, edit and delete an activity; it shows on both timelines, newest first; a stage change adds an entry | 5 |
| `dashboard.spec.ts` | Winning a deal changes the figures and charts; a follow-up logged from the dashboard appears, can be ticked and unticked, and is gone on the next visit once done; all three visuals are drawn | 5, 6, 7 |

### Checks by hand

Tests can't judge how the app looks or feels, so these are done before calling it finished (SC7, SC8). The results go in `docs/STATUS.md`.

1. **Clean install:** follow the steps in `docs/STATUS.md` on a fresh copy, using nothing else.
2. **Full run in Chrome,** the way a salesperson would: every section and every action, with the console open.
3. **Other browsers:** open every screen and try its main actions in Edge, Brave, Firefox and Safari. I may not be able to click through all of these myself, so you may need to do some of them. `docs/STATUS.md` will say who checked what.
4. **The look:** compare the dashboard and pipeline with mockup D, and every screen with the brand skill, at 1280px and 1024px wide.
5. **Restart:** make a change, stop the app, start it again, and check the change is there.
6. **Offline:** turn the network off and use every section.
7. **Speed:** with 5,000 of each record, searching, sorting, changing page and dropping a card should each feel instant, aiming for under half a second.

## Traceability

This shows where every part of `docs/intent.md` and `docs/spec.md` is built and tested in this plan. Update it when a requirement, a phase or a test changes.

- **Phase** is where it's built. The last phase listed is the one that completes it.
- **By hand** is the number of the check under "Checks by hand" above.

### Requirements

| ID | Requirement | SC | Phase | Backend tests | Frontend tests | End-to-end tests | By hand |
|---|---|---|---|---|---|---|---|
| R1 | Install once, then start with one command | 1 | 1 | - | - | `start.spec.ts` | 1 |
| R2 | Works with no internet | 1 | 1 | - | - | `start.spec.ts` | 6 |
| R3 | New database is created and filled | 1 | 2 | `test_database.py`<br>`test_seed.py` | - | `start.spec.ts` | 1 |
| R4 | Reset command asks first | 2 | 2, 3 | `test_seed.py` | - | `reset.spec.ts` | - |
| R5 | Every change is kept | 2 | 2, 3 | `test_database.py` | - | `organizations.spec.ts`<br>`contacts.spec.ts`<br>`deals.spec.ts` | 5 |
| R6 | Quick with 5,000 of each record | 2 | 3, 4, 5 | `test_organizations.py`<br>`test_contacts.py`<br>`test_deals.py` | `DataTable.test.tsx` | - | 7 |
| R7 | Tables: search, sort, pages, add, edit, delete | 2 | 3, 4, 5 | `test_organizations.py`<br>`test_contacts.py`<br>`test_deals.py` | `DataTable.test.tsx` | `organizations.spec.ts`<br>`contacts.spec.ts`<br>`deals.spec.ts` | - |
| R8 | Which fields search looks in | 2 | 3, 4, 5 | `test_organizations.py`<br>`test_contacts.py`<br>`test_deals.py` | - | `organizations.spec.ts`<br>`contacts.spec.ts`<br>`deals.spec.ts` | - |
| R9 | Contact status filter | 3 | 4 | `test_contacts.py` | - | `contacts.spec.ts` | - |
| R10 | Deals table columns and late badge | 4 | 5 | `test_deals.py` | - | `deals.spec.ts` | - |
| R11 | Organization fields | 2 | 3 | `test_organizations.py` | `validation.test.ts` | `organizations.spec.ts` | - |
| R12 | Contact fields | 2 | 4 | `test_contacts.py` | `validation.test.ts` | `contacts.spec.ts` | - |
| R13 | Deal fields and the main-contact rule | 2 | 5 | `test_deals.py` | `validation.test.ts`<br>`DealForm.test.tsx` | `deals.spec.ts` | - |
| R14 | Usual probability for each stage | 4 | 5 | `test_stages.py` | `stages.test.ts`<br>`DealForm.test.tsx` | `pipeline.spec.ts` | - |
| R15 | Contact can't change organization while on a deal | 2 | 4 | `test_contacts.py` | - | `contacts.spec.ts` | - |
| R16 | Every delete asks first | 2 | 3, 4, 5, 6 | - | `DeleteDialog.test.tsx` | `organizations.spec.ts`<br>`contacts.spec.ts`<br>`deals.spec.ts`<br>`activities.spec.ts` | - |
| R17 | Organization delete blocked | 2 | 3, 4, 5 | `test_organizations.py` | `DeleteDialog.test.tsx` | `organizations.spec.ts` | - |
| R18 | Contact delete blocked | 2 | 4 | `test_contacts.py` | `DeleteDialog.test.tsx` | `contacts.spec.ts` | - |
| R19 | Deleting takes activities with it | 2 | 4, 5 | `test_contacts.py`<br>`test_deals.py` | `DeleteDialog.test.tsx` | `deals.spec.ts` | - |
| R20 | Backend enforces the delete rules | 2 | 3, 4, 5 | `test_organizations.py`<br>`test_contacts.py`<br>`test_deals.py` | - | - | - |
| R21 | Organization page | 3 | 3, 4, 5 | `test_organizations.py` | - | `record-pages.spec.ts` | - |
| R22 | Contact page | 3 | 4, 6 | `test_contacts.py`<br>`test_timeline.py` | - | `record-pages.spec.ts`<br>`activities.spec.ts` | - |
| R23 | Deal page | 3 | 5, 6 | `test_deals.py`<br>`test_timeline.py` | - | `record-pages.spec.ts`<br>`activities.spec.ts` | - |
| R24 | Log activity | 5 | 6, 8 | `test_activities.py` | `validation.test.ts` | `activities.spec.ts`<br>`dashboard.spec.ts` | - |
| R25 | Edit, delete and finish activities | 5 | 6, 8 | `test_activities.py` | - | `activities.spec.ts`<br>`dashboard.spec.ts` | - |
| R26 | Timelines, newest first | 5 | 6 | `test_timeline.py` | - | `activities.spec.ts` | - |
| R27 | Stage change adds an entry | 5 | 5, 6 | `test_stages.py`<br>`test_timeline.py` | - | `activities.spec.ts` | - |
| R28 | Board columns and cards | 4 | 7 | `test_pipeline.py` | - | `pipeline.spec.ts` | 4 |
| R29 | Dragging sets stage and place | 4 | 5, 7 | `test_positions.py`<br>`test_stages.py` | `board.test.ts` | `pipeline.spec.ts` | 3 |
| R30 | Totals change at once, and undo on failure | 4 | 7 | `test_pipeline.py` | `board.test.ts` | `pipeline.spec.ts` | - |
| R31 | Add a deal in a column | 4 | 7 | `test_positions.py` | - | `pipeline.spec.ts` | - |
| R32 | Won and Lost lists, last 90 days | 4 | 7 | `test_pipeline.py`<br>`test_positions.py` | `board.test.ts` | `pipeline.spec.ts` | - |
| R42 | Board filter | 4 | 7 | - | - | `pipeline.spec.ts` | - |
| R33 | Summary figures | 6 | 8 | `test_dashboard.py` | `format.test.ts` | `dashboard.spec.ts` | - |
| R34 | Line chart and bar chart | 6, 7 | 8 | `test_dashboard.py` | - | `dashboard.spec.ts` | 4 |
| R35 | Funnel and open pipeline bar | 6, 7 | 8 | `test_dashboard.py` | - | `dashboard.spec.ts` | 4 |
| R36 | Recent activity | 6 | 8 | `test_dashboard.py` | - | `dashboard.spec.ts` | - |
| R37 | Follow-ups | 5, 6 | 8 | `test_dashboard.py` | `followUps.test.ts` | `dashboard.spec.ts` | - |
| R38 | Figures always come from current data | 6 | 8 | `test_dashboard.py` | - | `dashboard.spec.ts` | - |
| R39 | No console errors | 8 | Every phase | - | - | Every file | 2 |
| R40 | One command runs every test | 8 | 1 | `npm test` itself | `npm test` itself | `npm test` itself | - |
| R41 | Same in all five browsers | 7, 8 | Every phase | - | - | Every file | 3 |

R42 was added after the others, so it sits with the rest of the pipeline.

### Concerns

Each agreed answer in the spec, and where it ends up.

| No. | Answer | Found in | Phase | Proof |
|---|---|---|---|---|
| 1 | Fonts ship with the app | R2 | 1 | `start.spec.ts`, hand check 6 |
| 2 | Block a main contact from changing organization | R15 | 4 | `test_contacts.py`, `contacts.spec.ts` |
| 3 | Contact picker follows the organization | R13 | 5 | `DealForm.test.tsx`, `deals.spec.ts` |
| 4 | Six stage colors | R28, R35 | 1, 7, 8 | `stages.test.ts`, hand check 4 |
| 5 | Readable text on brand colors | Design: Colors | 1, 9 | Contrast check in Phase 9, hand check 4 |
| 6 | Funnel uses stage histories | R35 | 2, 8 | `test_seed.py`, `test_dashboard.py` |
| 7 | Close date on Won, Lost and reopening | R13, R34 | 5 | `test_stages.py`, `test_deals.py`, `pipeline.spec.ts` |
| 8 | Stage entries can't be edited | R25, R26, R27 | 5, 6 | `test_activities.py`, `test_timeline.py` |
| 9 | Stage and probability changed together | R14 | 5 | `test_stages.py`, `DealForm.test.tsx` |
| 10 | Won and Lost limited to 90 days | R32 | 5, 7 | `test_pipeline.py`, `test_deals.py`, `pipeline.spec.ts` |
| 11 | Follow-ups: overdue, next 14 days, and a count of later ones | R37 | 8 | `test_dashboard.py` |
| 12 | Contact status stays manual | R12 | None | Nothing to build |
| 13 | Reset works while the app runs | R4 | 2, 3 | `reset.spec.ts` |
| 14 | Sample dates relative to today | R3 | 2 | `test_seed.py` |
| 15 | Place a card after another deal | R29 | 5, 7 | `test_positions.py`, `pipeline.spec.ts` |
| 16 | Six follow-up groups | R37 | 8 | `followUps.test.ts` |
| 17 | Funnel covers 12 months | R35 | 2, 8 | `test_seed.py`, `test_dashboard.py` |
| 18 | What to keep from the mockup | R24, R42 | 1, 7, 8 | `dashboard.spec.ts`, `pipeline.spec.ts`, hand check 4 |
| 19 | Stage changed from a form goes to the top | R29 | 5 | `test_positions.py` |
| 20 | Labels under the totals bar | Design: Pipeline | 7 | Hand check 4 |
| 21 | Add first, then round once | R30, R33 | 7, 8 | `test_pipeline.py`, `test_dashboard.py`, `board.test.ts` |

### Success criteria

| SC | What it asks | Requirements | Proven by the end of |
|---|---|---|---|
| 1 | Install, start, see sample data | R1, R2, R3 | Phase 9 |
| 2 | Add, find, sort, edit, delete, and nothing is lost | R4, R5, R6, R7, R8, R11, R12, R13, R15, R16, R17, R18, R19, R20 | Phase 9 |
| 3 | Status filter and linked records | R9, R21, R22, R23 | Phase 6 |
| 4 | The pipeline board | R10, R14, R28, R29, R30, R31, R32, R42 | Phase 7 |
| 5 | Activities, timelines and follow-ups | R24, R25, R26, R27, R37 | Phase 8 |
| 6 | Dashboard figures match the data | R33, R34, R35, R36, R37, R38 | Phase 8 |
| 7 | Looks sharp and follows the brand | R34, R35, R41 | Phase 9 |
| 8 | Used end to end in real browsers | R39, R40, R41 | Phase 9 |

Criteria 1, 2, 7 and 8 also need checks by hand, so they're only fully proven in Phase 9. For criterion 2, those are the restart and the speed checks.

### Constraints from the intent

| Constraint | Covered by |
|---|---|
| The agreed technology | The stack in the spec's design, set up in Phase 1 |
| Will grow into a full business system | The code structure in the spec: `sales` is the first area, and others go beside it |
| One command on Mac, Linux and Windows | R1. Only tried on a Mac unless other computers are available (see Risks) |
| No internet needed | R2 |
| Every change is kept | R5 |
| Reset command that asks first | R4 |
| Install steps in `docs/STATUS.md` | R1, Phase 1, hand check 1 |
| Five browsers | R41 |
| Quick with a few thousand records | R6, and the board's check in Phase 7 |
| Left out of the MVP: sign-in, dark mode, phones, AI and the rest | Not in any phase |

### Is the order right?

Each phase only needs things built before it.

| Phase | Needs | Why it goes here |
|---|---|---|
| 1. Setup | Nothing | Everything runs on it |
| 2. Database and sample data | 1 | Every screen shows data from it. The browser tests need the reset. Tested without screens, since there are none yet |
| 3. Organizations | 2 | Contacts and deals belong to an organization. It also builds the shared table, forms and delete dialog. The names in its blocked-delete list become links in Phases 4 and 5 |
| 4. Contacts | 3 | Needs the organization picker. Its blocked-delete rule uses the sample deals, so it can be tested before Phase 5 |
| 5. Deals | 3, 4 | Needs both an organization and a main contact. Builds the stage-change rules |
| 6. Activities and timelines | 4, 5 | Goes on the contact and deal pages, and shows the stage changes from Phase 5 |
| 7. Pipeline | 5 | Uses the stage-change rules and the Deals table's stage filter |
| 8. Dashboard | 5, 6 | Adds up deals, stage changes, activities and follow-ups |
| 9. Finish | All | Checks the finished app |
