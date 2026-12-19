# Status

No code yet: the app can't be run.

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

## Next

- Build the MVP, starting with Phase 1 of `docs/plan.md`. It needs Node 24 or later: run `nvm use 26` first.
