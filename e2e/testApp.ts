import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Ports of their own, so the tests can run beside "npm run dev".
export const APP_PORT = 5174;
export const API_PORT = 8001;

export const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// The backend only treats a database as a test one if its name ends in ".test.db".
export const TEST_DATABASE = path.join(PROJECT_ROOT, 'data', 'e2e.test.db');

/** Stops the tests unless the app they're about to use is on the test database. */
export async function checkTestDatabase(): Promise<void> {
  const response = await fetch(`http://127.0.0.1:${APP_PORT}/api/health`);
  const { database } = (await response.json()) as { database: string };
  if (database !== 'test') throw new Error("The app isn't using the test database. Stopping.");
}

/** Puts the sample data back. The command refuses any database that isn't a test one. */
export function resetData(): void {
  execFileSync(
    'uv',
    ['run', 'python', '-m', 'backend.app.reset', '--yes', '--only-test-database'],
    { cwd: PROJECT_ROOT, env: { ...process.env, ACCOUNTABLE_DB: TEST_DATABASE }, stdio: 'pipe' },
  );
}
