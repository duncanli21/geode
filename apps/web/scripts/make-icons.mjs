// Draws the Geode app icons from the logo mark (the design is in docs/brand.md).
// Run from the repo root: node apps/web/scripts/make-icons.mjs
// Uses the Playwright that the browser tests already install.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const out = (f) => fileURLToPath(new URL(`../public/${f}`, import.meta.url));
const PURPLE = '#5B2FD1';

// The mark on a 120×120 grid: a stone rim, a lilac crystal ring, a dark hollow,
// a play-button crystal in three facets and an amber sparkle.
const MARK = `
<polygon points="60,6 98,18 114,54 104,94 66,114 26,106 8,70 18,28" fill="#EDE6DA" stroke="#EDE6DA" stroke-width="8" stroke-linejoin="round"/>
<polygon points="60,17.9 89.6,27.2 102.1,55.3 94.3,86.5 64.7,102.1 33.5,95.9 19.4,67.8 27.2,35" fill="#B79CF0" stroke="#B79CF0" stroke-width="4" stroke-linejoin="round"/>
<polygon points="60,25.4 84.3,33.1 94.6,56.2 88.2,81.8 63.8,94.6 38.2,89.4 26.7,66.4 33.1,39.5" fill="#24163F" stroke="#24163F" stroke-width="3" stroke-linejoin="round"/>
<polygon points="47,40 47,82 58,60" fill="#6D3FE0"/>
<polygon points="47,40 84,60 58,60" fill="#D9C7FF"/>
<polygon points="47,82 84,60 58,60" fill="#9B74F7"/>
<path d="M82 30l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2z" fill="#FFB340"/>`;

// scale: how much of the square the mark fills; radius: corner rounding (0 = square).
const icon = (scale, radius) => {
  const s = 120 * scale;
  const o = (120 - s) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="${radius}" fill="${PURPLE}"/><g transform="translate(${o} ${o}) scale(${scale})">${MARK}</g></svg>`;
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
