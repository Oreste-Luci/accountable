// Stops with a clear message on a version of Node.js that's too old.
const NEEDED = 24;
const major = Number(process.versions.node.split('.')[0]);

if (major < NEEDED) {
  console.error(
    `\nAccountable needs Node.js ${NEEDED} or later, and this is ${process.versions.node}.` +
      `\nInstall a newer one from https://nodejs.org, or run "nvm use 26" if you use nvm.\n`,
  );
  process.exit(1);
}
