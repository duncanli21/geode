// Draws the banner at the top of README.md. See docs/brand.md.
// One dark banner with its own background, so it reads the same in GitHub's light and dark themes
// and in the GitHub phone app (which ignores <picture> light/dark switching).
// The README shows it as one full-width image, often on a phone about 360 pixels wide, so there is
// only the wordmark and the tagline, both large and centred.
// Run from the repo root: pnpm make-banner
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { record } from './drawn-from.mjs';
import { brand, mark } from './mark.mjs';

const require = createRequire(import.meta.url);
const font = (file) =>
  readFileSync(require.resolve(`@fontsource/bricolage-grotesque/files/${file}`)).toString('base64');
const inter = (w) =>
  readFileSync(require.resolve(`@fontsource/inter/files/inter-latin-${w}-normal.woff2`)).toString('base64');

const outDir = fileURLToPath(new URL('../../../docs/assets/', import.meta.url));
mkdirSync(outDir, { recursive: true });

const themes = {
  dark: { bg: brand.basalt, word: brand.stone, tagline: brand.lilac, rim: brand.stone },
};

// The wordmark from the launch kit: "ge", the mark in place of the "o", then "de".
const wordmark = (t) =>
  `ge<svg viewBox="0 0 120 120" style="width:.56em;height:.56em;vertical-align:-.035em;margin:0 .012em 0 .02em">${mark(t.rim)}</svg>de`;

const page = (t) => `<!doctype html><style>
@font-face{font-family:B;font-weight:800;src:url(data:font/woff2;base64,${font('bricolage-grotesque-latin-800-normal.woff2')}) format('woff2')}
@font-face{font-family:I;font-weight:600;src:url(data:font/woff2;base64,${inter(600)}) format('woff2')}
html,body{margin:0;background:transparent}
.b{width:960px;height:400px;box-sizing:border-box;padding-bottom:10px;border-radius:32px;background:${t.bg};
  display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:I,sans-serif}
.w{font-family:B;font-weight:800;font-size:200px;line-height:1;letter-spacing:-.04em;color:${t.word};white-space:nowrap}
.t{font-weight:600;font-size:44px;line-height:1;letter-spacing:-.01em;color:${t.tagline};margin-top:26px}
</style><div class="b"><div class="w">${wordmark(t)}</div><div class="t">Crack open the good stuff.</div></div>`;

const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 960, height: 400 }, deviceScaleFactor: 2 });
for (const [name, t] of Object.entries(themes)) {
  await p.setContent(page(t));
  await p.evaluate(() => document.fonts.ready);
  await p.locator('.b').screenshot({ path: `${outDir}readme-banner-${name}.png`, omitBackground: true });
  console.log(`wrote docs/assets/readme-banner-${name}.png`);
}
await browser.close();
record('banner'); // for pnpm check-icons
