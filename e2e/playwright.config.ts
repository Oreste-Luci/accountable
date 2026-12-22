import { existsSync } from 'node:fs';
import { defineConfig, devices, type Project } from '@playwright/test';
import { API_PORT, APP_PORT, PROJECT_ROOT, TEST_DATABASE } from './testApp';

const desktop = { viewport: { width: 1440, height: 900 } };

const EDGE_PATHS = [
  '/Applications/Microsoft Edge.app',
  '/opt/microsoft/msedge/msedge',
  `${process.env['ProgramFiles(x86)']}\\Microsoft\\Edge\\Application\\msedge.exe`,
  `${process.env.ProgramFiles}\\Microsoft\\Edge\\Application\\msedge.exe`,
];
const hasEdge = EDGE_PATHS.some((path) => existsSync(path));
if (!hasEdge && !process.env.TEST_WORKER_INDEX) {
  console.log("Microsoft Edge isn't installed, so its tests are skipped.");
}

const edge: Project = {
  name: 'edge',
  use: { ...devices['Desktop Edge'], ...desktop, channel: 'msedge' },
};

export default defineConfig({
  testDir: './tests',
  outputDir: '../test-results',
  // Every browser shares one database, so tests run one at a time.
  workers: 1,
  fullyParallel: false,
  // A test.only left behind would skip the other tests and still pass.
  forbidOnly: true,
  reporter: [['list']],
  globalSetup: './globalSetup.ts',
  use: {
    baseURL: `http://127.0.0.1:${APP_PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'], ...desktop, channel: 'chrome' } },
    ...(hasEdge ? [edge] : []),
    { name: 'firefox', use: { ...devices['Desktop Firefox'], ...desktop } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], ...desktop } },
  ],
  // The tests start their own servers, and never use one that's already running.
  webServer: [
    {
      command: `uv run uvicorn backend.app.main:app --port ${API_PORT} --log-level warning`,
      cwd: PROJECT_ROOT,
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      env: { ACCOUNTABLE_DB: TEST_DATABASE },
      reuseExistingServer: false,
    },
    {
      command: 'npm run dev --workspace frontend -- --logLevel warn',
      cwd: PROJECT_ROOT,
      url: `http://127.0.0.1:${APP_PORT}`,
      env: { ACCOUNTABLE_PORT: String(APP_PORT), ACCOUNTABLE_API_PORT: String(API_PORT) },
      reuseExistingServer: false,
    },
  ],
});
