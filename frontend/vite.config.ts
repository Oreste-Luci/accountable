import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// The end-to-end tests set these two, so they can run beside "npm run dev". They also get a
// cache folder of their own, because Vite allows one server for each.
const isTestServer = process.env.ACCOUNTABLE_PORT !== undefined;
const port = Number(process.env.ACCOUNTABLE_PORT ?? 5173);
const apiPort = Number(process.env.ACCOUNTABLE_API_PORT ?? 8000);

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  cacheDir: isTestServer ? 'node_modules/.vite-e2e' : 'node_modules/.vite',
  server: {
    host: '127.0.0.1',
    port,
    strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${apiPort}` },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/shared/testSetup.ts'],
    restoreMocks: true,
    // A test.only left behind would skip the other tests and still pass.
    allowOnly: false,
  },
});
