// Draws the Geode app icons from the logo mark (the design is in docs/brand.md).
// Run from the repo root: pnpm make-icons
// Uses the Playwright that the browser tests already install.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { record } from './drawn-from.mjs';
import { brand, mark, smallMark } from './mark.mjs';

const out = (f) => fileURLToPath(new URL(`../public/${f}`, import.meta.url));
const PURPLE = brand.iconPurple;

// scale: how much of the square the mark fills; radius: corner rounding (0 = square).
// art: the mark's SVG markup (the full mark unless given).
const icon = (scale, radius, art = mark(brand.stone)) => {
  const s = 120 * scale;
  const o = (120 - s) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="${radius}" fill="${PURPLE}"/><g transform="translate(${o} ${o}) scale(${scale})">${art}</g></svg>`;
};

const rounded = icon(0.78, 26); // home-screen "any" icons
const square = icon(0.74, 0); // iOS rounds the corners itself
const maskable = icon(0.68, 0); // Android crops to a circle or squircle; keep the mark in the safe zone
// The browser tab icon is drawn at 16 to 32 pixels, where the crystal blurs into a ring,
// so it uses the one-colour mark, larger, with a tighter corner.
const tab = icon(0.9, 22, smallMark(brand.stone, PURPLE));

writeFileSync(out('favicon.svg'), tab + '\n');

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, svg, size] of [
  ['icon-192.png', rounded, 192],
  ['icon-512.png', rounded, 512],
  ['apple-touch-icon.png', square, 180],
  ['icon-maskable-512.png', maskable, 512],
]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
  );
  await page.locator('svg').screenshot({ path: out(file), omitBackground: true });
  console.log('wrote', file);
}
await browser.close();
record('icons'); // for pnpm check-icons
