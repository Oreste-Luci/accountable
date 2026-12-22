# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design. The intent decides what we build; this spec says how. `docs/TECH_STACK.md` sets the technology, and the brand skill (`.claude/skills/brand`) sets the look.

## Concerns

These are gaps or conflicts found while writing the spec. Each one has an answer, which the rest of the spec follows. Answers 1 to 14 were confirmed as proposed on 17 Dec 2026. Answers 15 to 21 came from planning the build and were confirmed on 19 Dec 2026. The same day, an architect review led to changes in answers 6, 7, 9, 11, 15, 17 and 21.

1. **Google Fonts and offline use.** The brand fonts come from Google Fonts, but the app must work with no internet connection. *Proposal:* bundle the fonts with the app using the Fontsource npm packages, so nothing is fetched at run time.
2. **A contact who is a deal's main contact moves to another organization.** The intent doesn't say what happens, and the deal would break the rule that its main contact works at its organization. *Proposal:* block the change, the same way deletion is blocked, and list the deals whose main contact needs changing first.
3. **Changing a deal's organization.** The main contact must stay at the deal's organization. *Proposal:* the form only offers contacts from the chosen organization, and clears the main contact when the organization changes.
4. **Six stages, five brand colors.** The brand gives five colors for things side by side, and there are six stages. *Proposal:* the four open stages take the brand order (New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean), Won is Midnight and Lost is a muted grey. Raspberry is kept for things that need attention: late deals and overdue follow-ups.
5. **Contrast of brand colors.** White text on Cerulean (about 4.0:1) and on Raspberry (about 3.6:1) is below the 4.5:1 needed for small text, and Sea Green, Marigold and Coral are too light for text on white. *Proposal:* solid fills with white text only for large or bold text (buttons, big numbers); small badges and text use a light tint of the color with a darker "ink" version of it (see [Colors](#colors)). Contrast is checked during the build.
6. **What the sales funnel counts.** "How much value reaches each stage" needs to know the furthest stage each deal reached, including lost deals. *Proposal:* work it out from the deal's stage-change entries. A deal's furthest stage is the furthest open stage found in its current stage and in all its entries, with New as the minimum. It counts for every stage up to that one, even if it later moved back or was lost. It counts for Won only if it's Won now. The sample data includes stage histories so the funnel looks right.
7. **The close date of a won or lost deal.** The intent says "expected or actual close date" but not when one becomes the other. The month-by-month charts depend on it. *Proposal:* when a deal moves to Won or Lost, its close date becomes today, unless the user changed the date in the same save. It can be edited afterwards, but can't be in the future while the deal is won or lost. The app remembers the expected date, and puts it back if the deal returns to an open stage, unless the user edited the date in between.
8. **Stage-change entries.** *Proposal:* they are timeline entries made by the app, shown in the deal's timeline and the dashboard's recent activity. They can't be edited or deleted on their own, and are deleted with their deal. They don't appear in the main contact's timeline, since the intent only asks for logged activities there.
9. **Editing a deal's stage and probability in the same form.** *Proposal:* picking a new stage fills in its usual probability. If the user then edits the probability, their number is kept, even if it's the same as before.
10. **Won and Lost columns on the board grow forever.** With a few thousand deals, these columns would get very long. *Proposal:* the board shows every open deal, and Won and Lost show deals closed in the last 90 days, with a link to the rest in the Deals table. The column totals cover the cards shown, and the column heading says so.
11. **"Coming up" follow-ups.** *Proposal:* the dashboard shows every overdue follow-up and those due in the next 14 days, overdue first. If there are later ones, a line under the list counts them, such as "4 more after 2 Jan".
12. **Contact status doesn't follow won deals.** Winning a deal doesn't make its main contact a customer. *Proposal:* keep status manual in the MVP. Worth a later intent.
13. **Running the reset while the app is running.** *Proposal:* allowed. The reset rewrites the database; the open page shows the new data after a refresh, and the reset command says so.
14. **Sample data dates.** *Proposal:* sample dates are set relative to the day the data is made, so "late", "due soon" and "this month" always look right. The data is otherwise the same every time (fixed random seed), which keeps tests stable.
15. **Placing a card when some deals are hidden.** The board hides older Won and Lost deals, and its filter hides others, so a card's place on screen may not be its place in the column. *Proposal:* a move says which deal the card goes after, or that it goes to the top, not a number. A card dropped below the last one showing then stays right below it, whatever is hidden.
16. **Follow-ups due today or later this week.** The dashboard's groups had no place for them. *Proposal:* Overdue, Today, Tomorrow, This week, Next week and Later, leaving out empty groups. Weeks run Monday to Sunday.
17. **The funnel's time period.** *Proposal:* it counts deals created in the same 12 calendar months as the charts. A deal that was won and then reopened or lost counts up to Negotiation, not Won.
18. **Things in the mockup that the requirements don't define.** *Proposal:* keep the board's filter, and "Log activity" on the dashboard with a picker for the contact or deal. Leave out the dashboard's search box, "View all" beside recent activity, and the user's initials on the rail.
19. **Where a deal goes when its stage changes outside the board.** *Proposal:* to the top of its new column.
20. **Small white text on Cerulean in the totals strip.** It goes against Concern 5. *Proposal:* the stage names and values go under the bar.
21. **Rounding expected revenue.** *Proposal:* add the deals up first, then round once to the dollar, with half a dollar rounding up, the same way everywhere. Column figures can then differ from the board total by a dollar or two.

## Requirements

Each requirement has an ID so tests and the status file can point at it. The success criterion each one serves is in brackets.

### Running it

- **R1.** The one-time steps are: install Node.js and uv, then run `npm install` and `uv sync`. After that, `npm run dev` starts the backend and frontend together on Mac, Linux and Windows, and prints the address to open once both are ready. If either can't start, for example because its port is in use, both stop with a plain message. [SC1]
- **R2.** The app needs no internet connection once installed. [SC1]
- **R3.** When there's no database yet, the backend creates it and fills it with the sample data, all or nothing: if that's interrupted, the next start does it again. A database whose records were all deleted by the user stays empty. [SC1]
- **R4.** `npm run seed` asks "This replaces all your data with the sample data. Continue? (y/N)" and resets only on yes. `npm run seed -- --yes` skips the question. It also works when there's no database yet. [SC2]
- **R5.** Every change is saved to the database at once and is still there after a refresh and a restart. [SC2]
- **R6.** Tables stay quick with 5,000 organizations, 5,000 contacts and 5,000 deals: search, sort and pagination happen in the backend, 25 rows a page. [SC2]

### Tables (Organizations, Contacts, Deals)

- **R7.** Each table has a search box, sortable column headings (click to sort, click again to reverse), pagination, an Add button, and Edit and Delete on each row. Clicking a row opens the record's page, and the record's name is a real link. [SC2]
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
- **R13.** Deal: name, organization and main contact required; the main contact must work at the deal's organization (checked by the backend too). Value required, in whole US dollars, 0 or more. Probability 0 to 100. Close date required, and not after today if the deal is Won or Lost (Concern 7). [SC2]
- **R14.** A new deal takes its stage's usual probability (New 10, Qualified 20, Proposal 40, Negotiation 60, Won 100, Lost 0). When the stage changes, the probability resets to the new stage's usual value, except as in Concern 9. A move within a column changes neither the probability nor the close date. [SC4]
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

- **R24.** On a contact or deal page, "Log activity" opens a form: type (note, call, email), description (required), when it happened (defaults to now), and an optional follow-up date. The dashboard has "Log activity" too, where the form also asks which contact or deal it's for. [SC5]
- **R25.** Activities can be edited and deleted (with a confirmation). A follow-up can be marked done or not done from the timeline and from the dashboard. On the dashboard, a ticked one stays in view until the user leaves the page, so a mistake can be undone. Changing the follow-up date makes it not done again. [SC5]
- **R26.** A timeline lists entries newest first, by when they happened. A contact's timeline holds the activities logged on the contact and those logged on deals where they are the main contact, each of the latter labelled with the deal's name and linking to it. [SC5]
- **R27.** Every stage change, from any screen, adds an entry "Moved from Proposal to Negotiation" to the deal's timeline, with the time it happened. [SC5]

### Pipeline

- **R28.** One column per stage, in order. Each card shows the deal name, organization, value, probability and close date; a late card shows the Late badge and a Raspberry date. Clicking a card, or a row in the Won and Lost lists, opens the deal's page. [SC4]
- **R29.** Dragging a card to another column changes its stage and probability (R14, R27). Dragging within a column or to any position in another column sets its place, which is kept after a refresh. A stage changed anywhere else puts the deal at the top of its new column. [SC4]
- **R30.** The board shows the total value and expected revenue of all open deals. Each column shows its count, total value and expected revenue. All figures change the moment a card is dropped, before the save finishes; if the save fails, the card goes back and an error message appears. Several quick drags in a row all hold, and one failing doesn't undo the others. [SC4]
- **R31.** Each open-stage column has an add button that opens a short form at the top of the column (name, organization, main contact, value, close date) to add a deal at that stage; the new card goes at the top of the column. The page's own "Add deal" button opens the full deal form. [SC4]
- **R32.** Won and Lost show deals closed in the last 90 days as short lists, with a link to the rest (Concern 10). Cards can be dropped on them, and their rows can be dragged back to an open stage. They keep the order they were dropped in, like the other columns. [SC4]
- **R42.** A filter box on the board hides the cards that don't match the text, by deal, organization or main contact name. The totals don't change. [SC4]

### Dashboard

- **R33.** Summary figures: open pipeline value, expected revenue, revenue won this month, and revenue won over the last 12 months. [SC6]
- **R34.** A line chart of revenue won per month and a bar chart of deals won per month, for the last 12 months up to and including this month; months with none show zero. [SC6, SC7]
- **R35.** A funnel showing the value that reached each stage from New to Won, for deals created in the last 12 months (Concerns 6 and 17), and a bar of the open pipeline split by stage. [SC6, SC7]
- **R36.** Recent activity: the 10 newest timeline entries of any kind, including stage changes, each linking to its record. [SC6]
- **R37.** Follow-ups: overdue ones and those due in the next 14 days, grouped by when they're due (Concern 16), overdue first and marked in Raspberry, each with a checkbox to mark it done. A line under the list counts any due later than that (Concern 11). [SC5, SC6]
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

- `npm run dev` (`scripts/dev.mjs`) uses `concurrently` to run `uv run uvicorn backend.app.main:app --port 8000` and `vite`. The frontend calls relative `/api/...` paths, so there's no CORS setup and no address to configure. The proxy points at `127.0.0.1`, and both ports are fixed: if one is taken, the app stops rather than moving to another. The backend only answers requests addressed to `localhost` or `127.0.0.1`, so another website can't reach the data through a name of its own.
- The database path comes from the `ACCOUNTABLE_DB` environment variable, defaulting to `data/accountable.db`. The `data/` folder is in `.gitignore`. Tests set it to their own file, for the test server and for every reset. The test reset refuses to run if the path isn't set or is the real one, the test servers never reuse one that's already running, and the tests stop if the health check doesn't report the test database.
- SQLite runs with foreign keys turned on and WAL mode, so the reset and the running app don't trip over each other. A request that writes takes the write lock at its start (`BEGIN IMMEDIATE`, set through SQLAlchemy's connection events) and waits a few seconds for it if needed, so two writes can't work from the same old positions.
- Creating the tables and adding the sample data is one transaction. The backend does it when the database has no tables, not when the file is missing.

### Code structure

The code is organised by what the business does, not by technical type. Everything about deals is in a folder called `deals`, in the backend and in the frontend.

There are two levels:

- **A business area** is a part of the business with its own words and rules. The MVP has one: `sales`.
- **A module** is one thing inside an area. Sales has six: `organizations`, `contacts`, `deals`, `activities`, `pipeline` and `dashboard`. The first four own data. The last two only read it and present it.

`shared` holds technical code that knows nothing about sales, such as the database connection or a button.

```
package.json              root scripts and Playwright; frontend/ is an npm workspace
pyproject.toml, uv.lock
backend/
  app/
    main.py               starts the app, creates and fills a new database
    reset.py              the reset command
    shared/               database connection, clock, errors, search and paging
    sales/
      tables.py           the four sales tables
      sample_data.py
      organizations/
      contacts/
      deals/
      activities/
      pipeline/
      dashboard/
  tests/                  pytest
frontend/
  src/
    app/                  start-up, routes, icon rail
    shared/               API calls, formatting, styles, buttons, dialogs, data table
    sales/                the same six modules as the backend
e2e/                      Playwright tests
scripts/                  the start script behind npm run dev, and the Node.js version check
data/                     SQLite file (ignored by git)
```

**Inside a backend module:**

- `routes.py` handles web requests and nothing else.
- `schemas.py` says what goes in and out.
- `service.py` does the work: one function for each thing the user can do, such as `change_stage` or `log_activity`, in one transaction.
- `rules.py` holds business rules as plain functions, with no database or web code, so they're easy to read and test. Only `deals` needs one for now.

**Inside a frontend module:** its pages, its components, its form checks, and `api.ts` with its queries and saves.

**Rules that keep it tidy:**

1. `shared` never uses anything from `sales`.
2. Only the module that owns a record changes it. Others call its `service.py`. For example, `deals` asks `activities` to add a stage-change entry. The one exception is deleting a contact or deal, where the database removes its activities.
3. Modules inside sales may read each other's tables, since they're one area and share one database.
4. Names in the code match the words below.

**Words used in sales**

| Word | What it means |
|---|---|
| Organization | A company we do business with |
| Contact | A person at an organization. A lead is a contact with the lead status |
| Deal | A possible sale to an organization, through its main contact |
| Stage | Where a deal is: New, Qualified, Proposal, Negotiation, Won or Lost |
| Open | A deal that isn't Won or Lost |
| Late | An open deal whose close date has passed |
| Expected revenue | A deal's value times its probability of close |
| Activity | A note, call or email logged on a contact or deal |
| Stage change | An entry the app adds when a deal moves to another stage |
| Follow-up | The date on an activity when something needs doing next |
| Timeline | Activities and stage changes, newest first |

**Room to grow.** A new part of the business, such as accounting, gets its own folder beside `sales`, with its own tables and words. It uses sales only through its `service.py` functions, and never reads its tables directly. Sign-in and the move to Supabase would mostly touch `shared`.

**Left out on purpose,** because one user and one area don't need them: repository classes, interfaces with a single version, an event system, base classes for modules, and separate services. Add one only when a real need appears.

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
| expected_close_date | date | optional; the date to put back if a won or lost deal is reopened |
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

Expected revenue is not stored: it is `value × probability / 100`, worked out in queries. Totals are added up first, then rounded once (Concern 21).

### Business rules in the backend

- **Stage change** (`change_stage` in `sales/deals/service.py`) is the one place a deal's stage changes, whether from the form, the deal page or the board. In one transaction it sets the stage and probability (R14, Concern 9; the request includes a probability only if the user typed one), sets or restores the close date (Concern 7), puts the deal at its new place in the column, and adds the stage-change entry.
- **Remembered close date.** Moving from an open stage to Won or Lost saves the deal's date in `expected_close_date`. Moving between Won and Lost leaves that alone. It's cleared when the user edits the close date of a won or lost deal, and when the deal is reopened.
- **New deals.** A deal goes to the top of its column when added. One added straight to Won or Lost keeps the close date typed in and gets no stage-change entry.
- **Positions.** A move names the deal the card goes after, or none to put it at the top. If that deal has gone or is in another column, the answer is `409` and the board reloads. The backend works out the position, then renumbers that column, and the column it left, 0 to n−1. Columns hold at most a few thousand rows, so renumbering is cheap and keeps positions simple.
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
| `GET /contacts/options?q=&organization_id=` | Up to 20 matches for pickers; the organization is optional |
| `GET /deals?q=&stage=&sort=&dir=&page=` | Paged list |
| `POST /deals`, `GET/PUT/DELETE /deals/{id}` | As above |
| `GET /deals/{id}/delete-check` | Number of activities that would go |
| `GET /deals/{id}/timeline` | Activities and stage changes |
| `POST /deals/{id}/move` | `{stage, after_id}`: change stage and/or place; without `after_id` it goes to the top. The deal page's stage control uses this too |
| `POST /activities`, `PUT/DELETE /activities/{id}` | Log, edit, delete an activity |
| `PATCH /activities/{id}/follow-up` | `{done}` |
| `GET /pipeline` | Columns with their cards and totals, plus board totals |
| `GET /dashboard` | Every dashboard figure in one response |
| `GET /organizations/options?q=`, `GET /deals/options?q=` | Up to 20 matches for pickers |
| `GET /health` | Whether the backend is ready, and whether it's on a test database |

Pickers for organizations, contacts and deals are searchable select boxes that query the `options` endpoints as you type, so they stay quick with thousands of records. In the backend, the `options` routes are declared before the `{id}` ones, so "options" isn't read as an id.

The app avoids sending requests it knows will be refused. The contact form already has the contact's deals, so it blocks an organization change itself, and the delete dialogs use `delete-check` first. The backend still enforces every rule.

### Frontend

**Libraries**

| Need | Library |
|---|---|
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables | TanStack Table (server-side sorting and pagination) |
| Forms and validation | React Hook Form with Zod |
| Drag and drop | dnd-kit (`@dnd-kit/core`). Its sortable add-on isn't needed: the board works out the landing place from where the cards are |
| Charts | Recharts |
| Dialogs, menus, selects | Radix UI primitives, styled with our own CSS |
| Searchable pickers | Downshift |
| Date picker | React DayPicker (`@daypicker/react`) |
| Fonts | Fontsource packages for Instrument Sans, Instrument Serif, JetBrains Mono |
| Icons | Lucide |

Styling is plain CSS modules with CSS custom properties for the brand tokens. No component kit theme to fight.

TanStack Query uses `networkMode: 'always'` for every query and save. By default it waits while the browser is offline, which would freeze an app that runs on the same computer.

**Reference mockup.** The look follows mockup D: `docs/mockups/d-dashboard.html` and `docs/mockups/d-pipeline.html`, with a screenshot of each beside it. Mockups A to C are earlier options, kept for reference. Where this spec and the mockup differ, this spec wins.

**Routes**

`/` Dashboard · `/organizations` and `/organizations/:id` · `/contacts` and `/contacts/:id` · `/deals` and `/deals/:id` · `/pipeline`

**Layout.** A slim icon rail on Midnight down the left, 84px wide, with the "A" mark at the top, and the five sections as an icon with a short label under it. The current section has a soft Sea Green background and a Sea Green icon. The main area sits on the light page background `#F0F4F5`. Each page starts with a row holding the page title (with a short note beside it, such as the date), and the main actions (such as "Log activity" and "Add deal") on the right. The pipeline has its filter box there too. Content goes in white, rounded panels with no outline and a soft shadow. Designed for 1280px wide and up, and still usable down to 1024px.

**Tables.** One shared `DataTable` component: search box top left, Add button top right, sortable headings with an arrow on the sorted column, row actions (Edit, Delete) in a menu at the end of each row, and pagination at the bottom ("1–25 of 312"). The columns are:

- **Organizations:** name, industry, website.
- **Contacts:** name, job title, organization, email, phone, status.
- **Deals:** name, organization, main contact, stage, value, probability, expected revenue, close date.

Tables start sorted by name. Sorting ignores capitals, puts blanks last and stages in pipeline order, and uses the `id` to settle ties so that no row is repeated or skipped between pages. A page past the end shows the last page. The Deals table also has a stage filter, which the board's "See all won deals" and "See all lost deals" links use. Search waits 300 ms after typing stops. The table's search, sort, page and filter live in the URL, so a refresh or the back button keeps them.

**Forms.** Add and Edit open in a side panel that slides in from the right, so the table stays in view. Errors show under each field in plain words ("Enter a name"). Save is disabled while saving. If the chosen organization has no contacts, the deal form says "No contacts at Acme Ltd yet" with a link to add one. Closing a panel or dialog puts the keyboard focus back where it was.

**Record pages.** A header panel with the name, key facts and Edit and Delete buttons; below it, two columns: linked records on the left, timeline on the right.

**Timeline.** A vertical list, newest first. Each entry has an icon for its kind (note, call, email, stage change), the description, the time ("Today 14:05", "12 Mar 2026"), and for a follow-up a date chip and a done checkbox. Stage changes are shown smaller and in grey, as a quiet line between activities.

**Pipeline.** Top to bottom:

1. **Totals strip:** a Midnight panel with the number of open deals and how many are late, their total value, and their expected revenue in Sea Green. Beside them, one bar split by stage, with each stage's name and value in a row under it.
2. **Board:** the four open stages as columns on a light grey background, then a fifth column holding Won above Lost. The board scrolls sideways if the window is narrow. Columns grow with their cards and the page scrolls, not each column. A column shows 50 cards at first, with a "Show more" button for the next 50, so dragging stays smooth with thousands of deals. The totals cover them all.
   - **Column heading:** a color dot, the stage name, the count and an add button (R31), with the column's value and expected revenue under it.
   - **Cards:** white and rounded. Each shows the deal name, the main contact's initials and the organization, the value in JetBrains Mono, a thin probability bar in the stage's color with the percentage, and the close date. A late card shows its date in Raspberry ink and a "Late" badge.
   - **Won and Lost:** white panels with "Last 90 days", the count, the value, the expected revenue, and a short list of deals (name, value, organization, close date), then a link to see all of them in the Deals table.
3. **Dragging:** a drag starts once the mouse has moved a few pixels, so a click still opens the deal. The card lifts with a shadow and tilts slightly, and a space opens where it will land. Drops update the cached data first, then save (R30). Saves run one at a time, in order. The board isn't reloaded while any are waiting. If one fails, only that move is undone. Without a mouse, the stage can be changed on the deal page.

**Dashboard.** Top to bottom:

1. **Midnight panel across the full width.** On the left: expected revenue from open deals as the big figure, "From USD 735,200 open across 20 deals" under it, a bar of open value split by stage with a legend (name and value), and two small figures: Won this month and Won in the last 12 months. On the right: revenue won per month as a line chart, with a Sea Green line, a soft fill under it and Sea Mist axis labels. This and the pipeline's totals strip are the only dark panels.
2. **Sales funnel beside Deals won per month.** The funnel is drawn as a funnel, one band per stage from New to Won in its stage color (Recharts' funnel chart), with each stage's value and its share of New listed beside it. Deals won per month is a bar chart with Cerulean bars.
3. **Follow-ups beside Recent activity.** Follow-ups are grouped as Overdue (in Raspberry), Today, Tomorrow, This week, Next week and Later, leaving out empty groups, each with a checkbox, an icon for its kind, the task, the record it's for and its date. Under them, a line counts any due later. Recent activity lists the time, a small tag for the kind (Stage, Call, Email, Note), the text and the record.

Charts have tooltips with the exact figure and month, light grid lines and no chart borders.

### Browser support

Chrome, Edge and Brave share the Chromium engine, Firefox has its own, and Safari uses WebKit. To keep all five working the same (R41):

- Drag and drop uses dnd-kit, which works with pointer events rather than the browser's own drag and drop, so the board behaves the same in every browser.
- Dates are picked with a date-picker component (React DayPicker inside a Radix popover) rather than the browser's own date input, which looks different in each browser, notably Safari.
- Money, numbers and dates are formatted with the built-in `Intl` functions, which give the same output in all five.
- Fonts are WOFF2 files from Fontsource, which all five support.
- Only CSS and JavaScript features supported by all five are used; Vite's default build target already allows for this. Scrollbars are left as each browser draws them.

### Look and feel

#### Fonts

- Instrument Sans for headings and body. Page titles 26px semibold, panel titles 15px semibold, body 14px.
- Instrument Serif is kept for a tagline or a quote. The MVP screens don't use one.
- JetBrains Mono for money, percentages, counts and dates in tables and cards.

#### Colors

| Token | Value | Use |
|---|---|---|
| `--sea-green` | `#06D6A0` | primary buttons (Midnight text), current nav item, New stage |
| `--marigold` | `#FFC145` | Qualified stage, warnings |
| `--coral` | `#F78C6B` | Proposal stage |
| `--cerulean` | `#118AB2` | information, Negotiation stage |
| `--raspberry` | `#EF476F` | late deals, overdue follow-ups |
| `--midnight` | `#073B4C` | text, icon rail, the dashboard's top panel, the pipeline's totals strip, Won stage |
| `--sea-mist` | `#CDD8DB` | text on Midnight |
| `--lost` | `#9FB3B9` | Lost stage (a darker Sea Mist, so it shows on white) |
| `--page` | `#F0F4F5` | page background |
| `--panel` | `#FFFFFF` | panels and cards |
| `--sea-green-ink` | `#03755A` | Sea Green text (5.1:1 on its tint) |
| `--marigold-ink` | `#8A5F00` | Marigold text (5.3:1 on its tint) |
| `--coral-ink` | `#A64A28` | Coral text (5.1:1 on its tint) |
| `--cerulean-ink` | `#0B6A8A` | Cerulean text and links (5.1:1 on its tint) |
| `--raspberry-ink` | `#B8264A` | Raspberry text (5.1:1 on its tint), and delete buttons with white text (6.2:1) |

Badges use a 15% tint of their color as background with the matching ink as text. Panels have no borders, including no single-edge accent borders. Gradients only for the soft fill under the line chart.

#### Words

Plain business English, short labels, no exclamation marks. Money always shows its currency: `USD 12,500` in tables, cards and tiles, with no cents. Examples:

- Buttons: "Add deal", "Log activity", "Save", "Cancel", "Delete".
- Empty table: "No deals match your search."
- Blocked delete: "Acme Ltd can't be deleted while it has contacts or deals. Move or delete these first:"
- Delete with linked records: "Delete Jane Smith? 6 activities and follow-ups will be deleted too."
- Save failed: "Couldn't save the change. Try again."

### Sample data

Made by `backend/app/sales/sample_data.py` with a fixed random seed and dates relative to today (Concern 14):

- 25 organizations in 6 industries (software, manufacturing, retail, healthcare, logistics, finance).
- 80 contacts, about half leads, a quarter qualified and a quarter customers.
- 60 deals: about 30 open across the four open stages, 5 of them late; about 20 won spread over the last 12 months; about 10 lost. Values from USD 2,000 to USD 120,000.
- Each deal has a believable stage history of stage-change entries. Won and Lost deals are placed newest first.
- About 200 activities over the last 6 months, with about 8 follow-ups overdue, 10 due in the next 14 days and the rest done.

### Testing

- **Backend (pytest):** every business rule: validation, the main-contact rule, deletion checks and cascades, stage change effects (probability, close date, entry, positions), late flag, search and sort, every dashboard figure against a small known data set, and the seed creating a complete data set.
- **Frontend (Vitest):** money and date formatting, stage colors, the optimistic pipeline totals, form validation schemas.
- **End to end (Playwright):** the tests run in four browsers: the installed Google Chrome, the installed Microsoft Edge (skipped with a message where Edge isn't installed), and Playwright's own Firefox and WebKit, downloaded once with `npx playwright install firefox webkit`. Brave is Chromium, so Chrome covers it; WebKit is close to Safari but not the same. The test config starts the backend on its own port with its own database (reset with `--yes`), and the frontend against it. One test per success criterion: land on the dashboard with data; add, search, sort, edit, delete in each table and check after a reload; each blocked delete; contact status filter; drag a card across and within columns and check after a reload; log an activity and a follow-up and see it on the timeline and dashboard; mark a deal won and see the dashboard change. Every test fails on any console error.
- A manual run in a real browser, end to end, before calling it done (SC8), recorded in `docs/STATUS.md`: the full run in Chrome, then every screen opened and its main actions tried in Edge, Brave, Firefox and Safari itself.

### Build order

`docs/plan.md` has the detailed phases. End-to-end tests are written along with each feature.

1. Project setup: root scripts, uv project, Vite app, fonts, tokens, layout shell, test runners wired into `npm test`.
2. Database, seed and reset command.
3. Organizations, then Contacts, then Deals: API, table, form, record page, delete rules.
4. Activities and timelines.
5. Pipeline board.
6. Dashboard.
7. The manual run in each browser, polish.
