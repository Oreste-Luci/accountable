# Status

No code yet: the app can't be run.

## Done

- **Intent refined** (`docs/intent.md`): added the deletion rules, required fields, the usual probability for each stage, deal activities showing on the main contact's timeline, the 12-month dashboard period, the scale target, the one-time install steps and the reset confirmation.
- **Agent instructions clarified** (`AGENTS.md`): `STATUS.md` is updated after every piece of work, docs changes included, and before committing.
- **Spec written** (`docs/spec.md`): requirements (R1 to R40, each tied to a success criterion) and the design: architecture, data model, API, frontend libraries and screens, brand tokens, sample data, tests and build order. It opens with 14 concerns, each with an answer; all were confirmed as proposed.
- **Browser support added** (`intent.md`, `TECH_STACK.md`, `spec.md`): it must work in current Chrome, Edge, Brave, Firefox and Safari. The spec adds R41, a browser-support section, end-to-end tests in Chrome, Edge, Firefox and WebKit, and a manual check in each browser.

## Next

- Set up the project and build the MVP, following the build order in `docs/spec.md`.
