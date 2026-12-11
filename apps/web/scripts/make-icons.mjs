// Draws the Geode app icons from the logo mark (the design is in docs/brand.md).
// Run from the repo root: node apps/web/scripts/make-icons.mjs
// Uses the Playwright that the browser tests already install.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { mark } from './mark.mjs';

const out = (f) => fileURLToPath(new URL(`../public/${f}`, import.meta.url));
const PURPLE = '#5B2FD1';

// scale: how much of the square the mark fills; radius: corner rounding (0 = square).
const icon = (scale, radius) => {
  const s = 120 * scale;
  const o = (120 - s) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="${radius}" fill="${PURPLE}"/><g transform="translate(${o} ${o}) scale(${scale})">${mark('#EDE6DA')}</g></svg>`;
};

const rounded = icon(0.78, 26); // browser tab and "any" icons
const square = icon(0.74, 0); // iOS rounds the corners itself
const maskable = icon(0.6, 0); // Android crops to a circle or squircle; keep the mark in the safe zone

writeFileSync(out('favicon.svg'), rounded + '\n');

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, svg, size] of [
  ['icon-192.png', rounded, 192],
  ['icon-512.png', rounded, 512],
  ['apple-touch-icon.png', square, 180],
  ['icon-maskable-512.png', maskable, 512],
]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.locator('svg').screenshot({ path: out(file), omitBackground: true });
  console.log('wrote', file);
}
await browser.close();
