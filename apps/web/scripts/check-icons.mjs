// Fails when the app icons or the README banner are out of step with what they are drawn from:
// the mark's shapes, the brand colours (both read through mark.mjs) or the drawing scripts.
// It needs no browser: it compares hashes with drawn-from.json, which the make scripts write.
// Run from the repo root: pnpm check-icons
import { current, recorded, sets } from './drawn-from.mjs';

const was = recorded();
const problems = [];
for (const [set, { command, script }] of Object.entries(sets)) {
  const now = current(set);
  if (was[set]?.sources !== now.sources) {
    problems.push(
      `The mark, the brand colours or ${script} changed since these images were last drawn:\n` +
        sets[set].images.map((path) => `    ${path}\n`).join('') +
        `  Run \`${command}\` and commit what it changes (the images and apps/web/scripts/drawn-from.json).`,
    );
    continue;
  }
  for (const [path, hash] of Object.entries(now.images)) {
    if (was[set].images?.[path] !== hash) {
      problems.push(
        `${path} is not the image \`${command}\` last drew. It is drawn by ${script}, not by hand.\n` +
          `  Change the script or the brand files, then run \`${command}\` and commit the result.`,
      );
    }
  }
}

if (problems.length) {
  console.error(`App icons and README banner are out of date (see docs/brand.md):\n\n${problems.join('\n\n')}`);
  process.exit(1);
}
console.log('App icons and README banner match the mark, the colours and their scripts.');
