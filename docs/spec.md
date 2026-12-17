# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design. The intent decides what we build; this spec says how. `docs/TECH_STACK.md` sets the technology, and the brand skill (`.claude/skills/brand`) sets the look.

## Concerns

These are gaps or conflicts found while writing the spec. Each one has an answer, which the rest of the spec follows. All 14 answers were confirmed as proposed on 17 Dec 2026.

1. **Google Fonts and offline use.** The brand fonts come from Google Fonts, but the app must work with no internet connection. *Proposal:* bundle the fonts with the app using the Fontsource npm packages, so nothing is fetched at run time.
2. **A contact who is a deal's main contact moves to another organization.** The intent doesn't say what happens, and the deal would break the rule that its main contact works at its organization. *Proposal:* block the change, the same way deletion is blocked, and list the deals whose main contact needs changing first.
3. **Changing a deal's organization.** The main contact must stay at the deal's organization. *Proposal:* the form only offers contacts from the chosen organization, and clears the main contact when the organization changes.
4. **Six stages, five brand colors.** The brand gives five colors for things side by side, and there are six stages. *Proposal:* the four open stages take the brand order (New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean), Won is Midnight and Lost is a muted grey. Raspberry is kept for things that need attention: late deals and overdue follow-ups.
5. **Contrast of brand colors.** White text on Cerulean (about 4.0:1) and on Raspberry (about 3.6:1) is below the 4.5:1 needed for small text, and Sea Green, Marigold and Coral are too light for text on white. *Proposal:* solid fills with white text only for large or bold text (buttons, big numbers); small badges and text use a light tint of the color with a darker "ink" version of it (see [Colors](#colors)). Contrast is checked during the build.
6. **What the sales funnel counts.** "How much value reaches each stage" needs to know the furthest stage each deal reached, including lost deals. *Proposal:* work it out from the deal's stage-change entries. A deal counts as having reached every stage up to its furthest one, and a deal added straight into a later column counts as having passed the earlier ones. Lost deals count up to the stage they were lost from. The sample data includes stage histories so the funnel looks right.
7. **The close date of a won or lost deal.** The intent says "expected or actual close date" but not when one becomes the other. The month-by-month charts depend on it. *Proposal:* when a deal moves to Won or Lost, its close date becomes today; it can be edited afterwards. Moving it back to an open stage leaves the date alone.
8. **Stage-change entries.** *Proposal:* they are timeline entries made by the app, shown in the deal's timeline and the dashboard's recent activity. They can't be edited or deleted on their own, and are deleted with their deal. They don't appear in the main contact's timeline, since the intent only asks for logged activities there.
9. **Editing a deal's stage and probability in the same form.** *Proposal:* if the stage changes and the probability is left as it was, the deal takes the new stage's usual probability. If both change, the probability typed in is kept.
10. **Won and Lost columns on the board grow forever.** With a few thousand deals, these columns would get very long. *Proposal:* the board shows every open deal, and Won and Lost show deals closed in the last 90 days, with a link to the rest in the Deals table. The column totals cover the cards shown, and the column heading says so.
11. **"Coming up" follow-ups.** *Proposal:* the dashboard shows every overdue follow-up and those due in the next 14 days, overdue first.
12. **Contact status doesn't follow won deals.** Winning a deal doesn't make its main contact a customer. *Proposal:* keep status manual in the MVP. Worth a later intent.
13. **Running the reset while the app is running.** *Proposal:* allowed. The reset rewrites the database; the open page shows the new data after a refresh, and the reset command says so.
14. **Sample data dates.** *Proposal:* sample dates are set relative to the day the data is made, so "late", "due soon" and "this month" always look right. The data is otherwise the same every time (fixed random seed), which keeps tests stable.

## Requirements

Each requirement has an ID so tests and the status file can point at it. The success criterion each one serves is in brackets.

### Running it

- **R1.** After installing Node.js and uv once, `npm install` then `npm run dev` starts the backend and frontend together on Mac, Linux and Windows, and prints the address to open. [SC1]
- **R2.** The app needs no internet connection once installed. [SC1]
- **R3.** When the database file doesn't exist, the backend creates it and fills it with the sample data. [SC1]
- **R4.** `npm run seed` asks "This replaces all your data with the sample data. Continue? (y/N)" and resets only on yes. `npm run seed -- --yes` skips the question. [SC2]
- **R5.** Every change is saved to the database at once and is still there after a refresh and a restart. [SC2]
- **R6.** Tables stay quick with 5,000 organizations, 5,000 contacts and 5,000 deals: search, sort and pagination happen in the backend, 25 rows a page. [SC2]

### Tables (Organizations, Contacts, Deals)

- **R7.** Each table has a search box, sortable column headings (click to sort, click again to reverse), pagination, an Add button, and Edit and Delete on each row. Clicking a row opens the record's page. [SC2]
- **R8.** Search matches, case-insensitively and anywhere in the text:
  - Organizations: name, website, industry.
  - Contacts: name, email, phone, job title, organization name.
  - Deals: name, organization name, main contact name.
  [SC2]
- **R9.** The Contacts table has a status filter: All, Lead, Qualified, Customer. It works together with search. [SC3]
- **R10.** The Deals table shows stage, value, probability, expected revenue and close date. A deal still open after its close date shows a "Late" badge and its date in Raspberry. [SC4]

### Records and validation

- **R11.** Organization: name required. Website, industry and notes optional. [SC2]
- **R12.** Contact: name and organization required. Email (checked for a valid format), phone, job title optional. Status is one of lead, qualified, customer; a new contact is a lead unless chosen otherwise. [SC2]
- **R13.** Deal: name, organization and main contact required; the main contact must work at the deal's organization (checked by the backend too). Value in whole US dollars, 0 or more. Probability 0 to 100. Close date required. [SC2]
- **R14.** A new deal takes its stage's usual probability (New 10, Qualified 20, Proposal 40, Negotiation 60, Won 100, Lost 0). When the stage changes, the probability resets to the new stage's usual value, except as in Concern 9. [SC4]
- **R15.** A contact's organization can't change while they are a main contact on a deal; the message lists those deals (Concern 2). [SC2]

### Deleting

- **R16.** Every delete asks first, in a dialog that names the record and says what happens to linked records. [SC2]
- **R17.** An organization with contacts or deals can't be deleted. The dialog says so and lists them (the first 10, then "and 12 more"), each linking to its page. [SC2]
- **R18.** A contact who is main contact on any deal can't be deleted. The dialog lists those deals. [SC2]
- **R19.** Deleting a contact or a deal also deletes its activities and follow-ups (and, for a deal, its stage-change entries). The dialog says how many. [SC2]
- **R20.** The backend enforces R17 to R19 as well, so a rule can't be broken by calling the API directly. [SC2]

### Record pages

- **R21.** Organization page: its details, its contacts and its deals, each in a short table linking to the record, with "Add contact" and "Add deal" that start with this organization filled in. [SC3]
- **R22.** Contact page: details, a link to their organization, their deals as main contact, and their timeline. [SC3]
- **R23.** Deal page: details (with the Late badge if late), links to its organization and main contact, and its timeline. The stage can be changed here too. [SC3]

### Activities and timelines

- **R24.** On a contact or deal page, "Log activity" opens a form: type (note, call, email), description (required), when it happened (defaults to now), and an optional follow-up date. [SC5]
- **R25.** Activities can be edited and deleted (with a confirmation). A follow-up can be marked done or not done from the timeline and from the dashboard. [SC5]
- **R26.** A timeline lists entries newest first, by when they happened. A contact's timeline holds the activities logged on the contact and those logged on deals where they are the main contact, each of the latter labelled with the deal's name and linking to it. [SC5]
- **R27.** Every stage change, from any screen, adds an entry "Moved from Proposal to Negotiation" to the deal's timeline, with the time it happened. [SC5]

### Pipeline

- **R28.** One column per stage, in order. Each card shows the deal name, organization, value, probability and close date; a late card shows the Late badge and a Raspberry date. [SC4]
- **R29.** Dragging a card to another column changes its stage and probability (R14, R27). Dragging within a column or to any position in another column sets its place, which is kept after a refresh. [SC4]
- **R30.** The board shows the total value and expected revenue of all open deals. Each column shows its count, total value and expected revenue. All figures change the moment a card is dropped, before the save finishes; if the save fails, the card goes back and an error message appears. [SC4]
- **R31.** Each column has an "Add deal" button that opens the deal form with that stage set; the new card goes at the top of the column. [SC4]
- **R32.** Won and Lost show deals closed in the last 90 days, with a link to the rest (Concern 10). [SC4]

### Dashboard

- **R33.** Summary figures: open pipeline value, expected revenue, revenue won this month, and revenue won over the last 12 months. [SC6]
- **R34.** A line chart of revenue won per month and a bar chart of deals won per month, for the last 12 months up to and including this month; months with none show zero. [SC6, SC7]
- **R35.** A funnel showing the value that reached each stage from New to Won (Concern 6), and a bar of the open pipeline split by stage. [SC6, SC7]
- **R36.** Recent activity: the 10 newest timeline entries of any kind, including stage changes, each linking to its record. [SC6]
- **R37.** Follow-ups: overdue ones and those due in the next 14 days, overdue first and marked in Raspberry, each with a checkbox to mark it done. [SC5, SC6]
- **R38.** Every figure is worked out by the backend from the current data, and the dashboard reloads it each time it is opened, so a deal marked won or a new follow-up shows at once. [SC6]

### Quality

- **R39.** No errors or warnings in the browser console on any screen. [SC8]
- **R40.** `npm test` runs the frontend unit tests, the backend unit tests and the end-to-end tests, uses its own database, and fails if any test fails. [SC8]
- **R41.** Every screen and action works and looks the same in the current and previous major versions of Chrome, Edge, Brave, Firefox and Safari, on desktop. [SC7, SC8]

## Design

### Overview

```
Browser ── React app (Vite, port 5173)
              │  /api/* is proxied by Vite to the backend
              ▼
           FastAPI backend (port 8000)
              │  SQLAlchemy Core
              ▼
           SQLite file: data/accountable.db
```

- `npm run dev` uses `concurrently` to run `uv run uvicorn backend.app.main:app --port 8000` and `vite`. The frontend calls relative `/api/...` paths, so there's no CORS setup and no address to configure.
- The database path comes from the `ACCOUNTABLE_DB` environment variable, defaulting to `data/accountable.db`. The `data/` folder is in `.gitignore`. Tests set it to their own file.
- SQLite runs with foreign keys turned on and WAL mode, so the reset and the running app don't trip over each other.

### Repository layout

```
package.json            root scripts; frontend/ and e2e/ as npm workspaces
pyproject.toml, uv.lock
backend/
  app/
    main.py             FastAPI app, routers, startup (create and seed if new)
    db.py               engine, metadata, table definitions
    schemas.py          Pydantic request and response models
    routers/            organizations, contacts, deals, activities, pipeline, dashboard
    services/           rules: deletion checks, stage changes, positions, dashboard figures
    seed.py             sample data; run as the reset command
  tests/                pytest
frontend/
  src/
    api/                typed fetch functions and TanStack Query hooks
    components/         layout, DataTable, dialogs, forms, badges, timeline
    pages/              Dashboard, Organizations, Contacts, Deals, Pipeline, record pages
    lib/                money and date formatting, stage colors
    styles/             tokens and global CSS
e2e/                    Playwright Test
data/                   SQLite file (ignored by git)
```

### Data model

All tables have an integer `id`, `created_at` and `updated_at`. Dates are stored as ISO text: `YYYY-MM-DD` for dates, local date and time for timestamps. The app runs on one machine, so it uses that machine's time zone throughout.

**organizations**

| Column | Type | Notes |
|---|---|---|
| name | text | required |
| website | text | optional |
| industry | text | optional |
| notes | text | optional |

**contacts**

| Column | Type | Notes |
|---|---|---|
| name | text | required |
| email, phone, job_title | text | optional |
| organization_id | int | required, references organizations, no cascade |
| status | text | `lead`, `qualified` or `customer` |

**deals**

| Column | Type | Notes |
|---|---|---|
| name | text | required |
| organization_id | int | required, references organizations, no cascade |
| main_contact_id | int | required, references contacts, no cascade |
| stage | text | `new`, `qualified`, `proposal`, `negotiation`, `won`, `lost` |
| value | int | whole US dollars, 0 or more |
| probability | int | 0 to 100 |
| close_date | date | expected, or actual once won or lost |
| position | int | order within its stage column, 0 at the top |

**activities**

| Column | Type | Notes |
|---|---|---|
| kind | text | `note`, `call`, `email` or `stage_change` |
| contact_id | int | set for an activity on a contact; cascade delete |
| deal_id | int | set for an activity on a deal; cascade delete |
| description | text | required for logged activities |
| happened_at | timestamp | when it happened |
| follow_up_date | date | optional |
| follow_up_done | bool | false by default |
| from_stage, to_stage | text | only for `stage_change` |

Exactly one of `contact_id` and `deal_id` is set (a check constraint). Indexes on the foreign keys, `deals(stage, position)`, `activities(happened_at)` and `activities(follow_up_date, follow_up_done)`.

Expected revenue is not stored: it is `value × probability / 100`, worked out in queries.

### Business rules in the backend

- **Stage change** (`services/stages.py`) is the one place a deal's stage changes, whether from the form, the deal page or the board. In one transaction it sets the stage and probability (R14, Concern 9), sets the close date to today on Won or Lost (Concern 7), puts the deal at its new place in the column, and adds the stage-change entry.
- **Positions.** A move gives the target index in the column. The backend renumbers that column, and the column it left, 0 to n−1. Columns hold at most a few thousand rows, so renumbering is cheap and keeps positions simple.
- **Deletion checks** return the blocking records, and the delete endpoints refuse with `409 Conflict` and that list if anything blocks.
- **Late** means stage is open (not Won or Lost) and `close_date` is before today. The API returns an `is_late` flag so the frontend doesn't work it out twice.

### API

All under `/api`, JSON in and out. Errors use FastAPI's standard shape, with field errors as `422` and rule breaks as `409` plus a readable `detail` and, where relevant, a `blocking` list.

| Method and path | Purpose |
|---|---|
| `GET /organizations?q=&sort=&dir=&page=` | Paged list: `{items, total, page, page_size}` |
| `POST /organizations`, `GET/PUT/DELETE /organizations/{id}` | Create, read (with its contacts and deals), update, delete |
| `GET /organizations/{id}/delete-check` | What would block a delete, for the dialog |
| `GET /contacts?q=&status=&sort=&dir=&page=` | Paged list |
| `POST /contacts`, `GET/PUT/DELETE /contacts/{id}` | As above; GET includes organization and deals |
| `GET /contacts/{id}/delete-check` | Blocking deals, or the number of activities that would go |
| `GET /contacts/{id}/timeline` | Activities on the contact and on deals where they are main contact |
| `GET /contacts/options?organization_id=` | Short list for the deal form's contact picker |
| `GET /deals?q=&stage=&sort=&dir=&page=` | Paged list |
| `POST /deals`, `GET/PUT/DELETE /deals/{id}` | As above |
| `GET /deals/{id}/delete-check` | Number of activities that would go |
| `GET /deals/{id}/timeline` | Activities and stage changes |
| `POST /deals/{id}/move` | `{stage, index}`: change stage and/or place |
| `POST /activities`, `PUT/DELETE /activities/{id}` | Log, edit, delete an activity |
| `PATCH /activities/{id}/follow-up` | `{done}` |
| `GET /pipeline` | Columns with their cards and totals, plus board totals |
| `GET /dashboard` | Every dashboard figure in one response |
| `GET /organizations/options` | Short list for pickers |

Pickers for organizations and contacts are searchable select boxes that query the `options` endpoints as you type, so they stay quick with thousands of records.

### Frontend

**Libraries**

| Need | Library |
|---|---|
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables | TanStack Table (server-side sorting and pagination) |
| Forms and validation | React Hook Form with Zod |
| Drag and drop | dnd-kit (sortable lists across columns) |
| Charts | Recharts |
| Dialogs, menus, selects | Radix UI primitives, styled with our own CSS |
| Date picker | react-day-picker |
| Fonts | Fontsource packages for Instrument Sans, Instrument Serif, JetBrains Mono |
| Icons | Lucide |

Styling is plain CSS modules with CSS custom properties for the brand tokens. No component kit theme to fight.

**Routes**

`/` Dashboard · `/organizations` and `/organizations/:id` · `/contacts` and `/contacts/:id` · `/deals` and `/deals/:id` · `/pipeline`

**Layout.** A left sidebar on Midnight with the Accountable wordmark and the five sections, the current one marked with a Sea Green pill. The main area sits on the light page background `#F0F4F5`, with a page title and the main action (such as "Add deal") at the top right. Content goes in white, rounded panels with no outline and a soft shadow. Designed for 1280px wide and up, and still usable down to 1024px.

**Tables.** One shared `DataTable` component: search box top left, Add button top right, sortable headings with an arrow on the sorted column, row actions (Edit, Delete) in a menu at the end of each row, and pagination at the bottom ("1–25 of 312"). Search waits 300 ms after typing stops. The table's search, sort, page and filter live in the URL, so a refresh or the back button keeps them.

**Forms.** Add and Edit open in a side panel that slides in from the right, so the table stays in view. Errors show under each field in plain words ("Enter a name"). Save is disabled while saving.

**Record pages.** A header panel with the name, key facts and Edit and Delete buttons; below it, two columns: linked records on the left, timeline on the right.

**Timeline.** A vertical list, newest first. Each entry has an icon for its kind (note, call, email, stage change), the description, the time ("Today 14:05", "12 Mar 2026"), and for a follow-up a date chip and a done checkbox. Stage changes are shown smaller and in grey, as a quiet line between activities.

**Pipeline.** Six columns side by side, scrolling sideways if needed. Each column heading has the stage name with its color dot, the count, total value and expected revenue. Cards are white, rounded, with the deal name, organization, value in mono and the close date. The board totals sit above the columns. While dragging, the card lifts with a shadow and the drop place opens up. Drops update the cached data first, then save (R30).

**Dashboard.** Top to bottom:

1. Four figure tiles: Open pipeline, Expected revenue, Won this month, Won in the last 12 months. Big numbers in JetBrains Mono.
2. Revenue won per month (line chart, Sea Green line with a light fill under it) beside Deals won per month (bar chart, Midnight bars).
3. The funnel (horizontal bars narrowing from New to Won, each in its stage color, with the value and the share of New) beside the open pipeline by stage (one stacked bar with a legend).
4. Follow-ups (overdue first) beside Recent activity.

Charts have tooltips with the exact figure and month, light grid lines and no chart borders.

### Browser support

Chrome, Edge and Brave share the Chromium engine, Firefox has its own, and Safari uses WebKit. To keep all five working the same (R41):

- Drag and drop uses dnd-kit, which works with pointer events rather than the browser's own drag and drop, so the board behaves the same in every browser.
- Dates are picked with a date-picker component (react-day-picker inside a Radix popover) rather than the browser's own date input, which looks different in each browser, notably Safari.
- Money, numbers and dates are formatted with the built-in `Intl` functions, which give the same output in all five.
- Fonts are WOFF2 files from Fontsource, which all five support.
- Only CSS and JavaScript features supported by all five are used; Vite's default build target already allows for this. Scrollbars are left as each browser draws them.

### Look and feel

#### Fonts

- Instrument Sans for headings and body. Page titles 28px semibold, panel titles 18px semibold, body 14px.
- Instrument Serif for the small tagline under the wordmark only.
- JetBrains Mono for money, percentages, counts and dates in tables and cards.

#### Colors

| Token | Value | Use |
|---|---|---|
| `--sea-green` | `#06D6A0` | primary buttons (Midnight text), current nav item, New stage |
| `--marigold` | `#FFC145` | Qualified stage, warnings |
| `--coral` | `#F78C6B` | Proposal stage |
| `--cerulean` | `#118AB2` | links, information, Negotiation stage |
| `--raspberry` | `#EF476F` | late deals, overdue follow-ups, delete buttons |
| `--midnight` | `#073B4C` | text, sidebar, Won stage |
| `--sea-mist` | `#CDD8DB` | text on the sidebar, Lost stage |
| `--page` | `#F0F4F5` | page background |
| `--panel` | `#FFFFFF` | panels and cards |
| `--sea-green-ink` | `#04805F` | Sea Green text on white (about 4.9:1) |
| `--marigold-ink` | `#9A6A00` | Marigold text on white (about 4.7:1) |
| `--coral-ink` | `#B4532F` | Coral text on white (about 4.9:1) |
| `--cerulean-ink` | `#0B6A8A` | Cerulean text and links on white (about 6:1) |
| `--raspberry-ink` | `#B8264A` | Raspberry text on white (about 6:1) |

Badges use a 15% tint of their color as background with the matching ink as text. Panels have no borders, including no single-edge accent borders. Gradients only for the soft fill under the line chart.

#### Words

Plain business English, short labels, no exclamation marks. Money always shows its currency: `USD 12,500` in tables, cards and tiles, with no cents. Examples:

- Buttons: "Add deal", "Log activity", "Save", "Cancel", "Delete".
- Empty table: "No deals match your search."
- Blocked delete: "Acme Ltd can't be deleted while it has contacts or deals. Move or delete these first:"
- Delete with linked records: "Delete Jane Smith? 6 activities and follow-ups will be deleted too."
- Save failed: "Couldn't save the change. Try again."

### Sample data

Made by `backend/app/seed.py` with a fixed random seed and dates relative to today (Concern 14):

- 25 organizations in 6 industries (software, manufacturing, retail, healthcare, logistics, finance).
- 80 contacts, about half leads, a quarter qualified and a quarter customers.
- 60 deals: about 30 open across the four open stages, 5 of them late; about 20 won spread over the last 12 months; about 10 lost. Values from USD 2,000 to USD 120,000.
- Each deal has a believable stage history of stage-change entries.
- About 200 activities over the last 6 months, with about 8 follow-ups overdue, 10 due in the next 14 days and the rest done.

### Testing

- **Backend (pytest):** every business rule: validation, the main-contact rule, deletion checks and cascades, stage change effects (probability, close date, entry, positions), late flag, search and sort, every dashboard figure against a small known data set, and the seed creating a complete data set.
- **Frontend (Vitest):** money and date formatting, stage colors, the optimistic pipeline totals, form validation schemas.
- **End to end (Playwright):** the tests run in four browsers: the installed Google Chrome, the installed Microsoft Edge (skipped with a message where Edge isn't installed), and Playwright's own Firefox and WebKit, downloaded once with `npx playwright install firefox webkit`. Brave is Chromium, so Chrome covers it; WebKit is close to Safari but not the same. The test config starts the backend on its own port with its own database (reset with `--yes`), and the frontend against it. One test per success criterion: land on the dashboard with data; add, search, sort, edit, delete in each table and check after a reload; each blocked delete; contact status filter; drag a card across and within columns and check after a reload; log an activity and a follow-up and see it on the timeline and dashboard; mark a deal won and see the dashboard change. Every test fails on any console error.
- A manual run in a real browser, end to end, before calling it done (SC8), recorded in `docs/STATUS.md`: the full run in Chrome, then every screen opened and its main actions tried in Edge, Brave, Firefox and Safari itself.

### Build order

1. Project setup: root scripts, uv project, Vite app, fonts, tokens, layout shell, test runners wired into `npm test`.
2. Database, seed and reset command.
3. Organizations, then Contacts, then Deals: API, table, form, record page, delete rules.
4. Activities and timelines.
5. Pipeline board.
6. Dashboard.
7. End-to-end tests, the manual run in a browser, polish.
