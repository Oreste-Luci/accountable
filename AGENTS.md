# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

## Tests

Run `npm test` from the project root after every change to the code, and fix any failures before calling the work done. It runs all the tests and fails if any test fails:

1. Backend unit tests (pytest)
2. Type check and frontend unit tests (Vitest)
3. End-to-end tests in Chrome, Edge (if installed), Firefox and WebKit (Playwright)

It stops at the first of these that fails, so run it again after a fix. A full run takes about 6 minutes. The tests start their own servers and use their own database. While working, run one part with `npm run test:backend`, `npm run test:frontend` or `npm run test:e2e`.

## Status

Update `docs/STATUS.md` at the end of every piece of work, including changes to docs such as `intent.md` or `TECH_STACK.md`, and before committing.
