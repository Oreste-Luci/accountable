// Starts the backend and the frontend together, and stops both if either one fails.
import net from 'node:net';
import { concurrently } from 'concurrently';

const BACKEND_PORT = 8000;
const FRONTEND_PORT = 5173;
const ADDRESS = `http://localhost:${FRONTEND_PORT}`;

function isPortTaken(port, host) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
  });
}

for (const port of [BACKEND_PORT, FRONTEND_PORT]) {
  if ((await isPortTaken(port, '127.0.0.1')) || (await isPortTaken(port, '::1'))) {
    console.error(
      `\nAccountable can't start because port ${port} is already in use.` +
        `\nIt may already be running in another window. Close that program, then try again.\n`,
    );
    process.exit(1);
  }
}

const { commands, result } = concurrently(
  [
    {
      name: 'backend',
      command: `uv run uvicorn backend.app.main:app --port ${BACKEND_PORT} --log-level warning`,
    },
    { name: 'frontend', command: 'npm run --silent dev --workspace frontend -- --logLevel warn' },
  ],
  { killOthersOn: ['failure', 'success'], prefixColors: ['cyan', 'green'] },
);

let stopped = false;
let stopRequested = false;
process.on('SIGINT', () => (stopRequested = true));
process.on('SIGTERM', () => (stopRequested = true));
result.then(
  () => (stopped = true),
  () => (stopped = true),
);

async function answers(url) {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

// The second check goes through the frontend to the backend, so it proves they're connected.
async function isReady() {
  return (
    (await answers(`http://127.0.0.1:${BACKEND_PORT}/api/health`)) &&
    (await answers(`http://127.0.0.1:${FRONTEND_PORT}/api/health`))
  );
}

console.log('\nStarting Accountable...\n');
while (!stopped && !(await isReady())) {
  await new Promise((resolve) => setTimeout(resolve, 200));
}
if (!stopped) console.log(`\nAccountable is ready. Open ${ADDRESS}\nPress Ctrl+C to stop it.\n`);

try {
  await result;
} catch {
  if (!stopRequested) {
    const failed = commands.filter((command) => !command.killed).map((command) => command.name);
    console.error(
      `\nAccountable stopped because the ${failed.join(' and ') || 'app'} couldn't keep running.` +
        ' The lines above say why.\n',
    );
    process.exitCode = 1;
  }
}
