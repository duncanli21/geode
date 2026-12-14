// Records what the app icons and the README banner were drawn from, in drawn-from.json next to
// this file, so that `pnpm check-icons` can tell when they need redrawing. See docs/brand.md.
//
// For each set of images it keeps two things:
// - sources: a hash of the mark's shapes, the brand colours and the script that draws the set;
// - images: a hash of each image the script wrote.
// make-icons.mjs and make-readme-banner.mjs update their own entry each time they run.
//
// The check compares hashes instead of redrawing the images, because the PNGs come from a browser
// screenshot and a different browser build or machine could change a few pixels.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { brand, mark, smallMark } from './mark.mjs';

const repo = new URL('../../../', import.meta.url);
const recordFile = new URL('drawn-from.json', import.meta.url);

export const sets = {
  icons: {
    command: 'pnpm make-icons',
    script: 'make-icons.mjs',
    images: [
      'apps/web/public/favicon.svg',
      'apps/web/public/icon-192.png',
      'apps/web/public/icon-512.png',
      'apps/web/public/apple-touch-icon.png',
      'apps/web/public/icon-maskable-512.png',
    ],
  },
  banner: {
    command: 'pnpm make-banner',
    script: 'make-readme-banner.mjs',
    images: ['docs/assets/readme-banner-dark.png'],
  },
};

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
// Text is hashed with LF line endings, so a checkout with CRLF endings gives the same hash.
const lf = (buffer) => buffer.toString('utf8').replace(/\r\n/g, '\n');

// The mark is hashed as the SVG that mark.mjs draws (with stand-in colours), not as files,
// so moving the brand files or rewording a comment in mark.mjs does not call for a redraw.
const sources = (set) =>
  sha256(
    JSON.stringify({
      brand,
      full: mark('RIM'),
      small: smallMark('RIM', 'BACKGROUND'),
      script: lf(readFileSync(new URL(sets[set].script, import.meta.url))),
    }),
  );

const image = (path) => {
  const bytes = readFileSync(new URL(path, repo));
  return sha256(path.endsWith('.svg') ? lf(bytes) : bytes);
};

export const current = (set) => ({
  sources: sources(set),
  images: Object.fromEntries(sets[set].images.map((path) => [path, image(path)])),
});

export const recorded = () => (existsSync(recordFile) ? JSON.parse(readFileSync(recordFile, 'utf8')) : {});

// Called by a make script once it has written its images.
export const record = (set) => {
  const all = { ...recorded(), [set]: current(set) };
  const sorted = Object.fromEntries(
    Object.keys(sets)
      .filter((s) => all[s])
      .map((s) => [s, all[s]]),
  );
  writeFileSync(recordFile, JSON.stringify(sorted, null, 2) + '\n');
};
