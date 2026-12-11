// Draws the banner at the top of README.md. See docs/brand.md.
// One dark banner with its own background, so it reads the same in GitHub's light and dark themes
// and in the GitHub phone app (which ignores <picture> light/dark switching).
// Run from the repo root: node apps/web/scripts/make-readme-banner.mjs
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { mark } from './mark.mjs';

const require = createRequire(import.meta.url);
const font = (file) =>
  readFileSync(require.resolve(`@fontsource/bricolage-grotesque/files/${file}`)).toString('base64');
const inter = (w) => readFileSync(require.resolve(`@fontsource/inter/files/inter-latin-${w}-normal.woff2`)).toString('base64');

const outDir = fileURLToPath(new URL('../../../docs/assets/', import.meta.url));
mkdirSync(outDir, { recursive: true });

const themes = {
  dark: { bg: '#15111A', ink: '#F3EEF8', muted: '#C9BEDA', rim: '#EDE6DA' },
};

const page = (t) => `<!doctype html><style>
@font-face{font-family:B;font-weight:800;src:url(data:font/woff2;base64,${font('bricolage-grotesque-latin-800-normal.woff2')}) format('woff2')}
@font-face{font-family:I;font-weight:400;src:url(data:font/woff2;base64,${inter(400)}) format('woff2')}
@font-face{font-family:I;font-weight:600;src:url(data:font/woff2;base64,${inter(600)}) format('woff2')}
html,body{margin:0;background:transparent}
.b{width:960px;height:260px;box-sizing:border-box;padding:0 56px;border-radius:28px;background:${t.bg};color:${t.ink};
  display:flex;align-items:center;gap:36px;font-family:I,sans-serif}
svg{width:156px;height:156px;flex-shrink:0}
.w{font-family:B;font-weight:800;font-size:112px;line-height:.9;letter-spacing:-.04em}
.t{font-weight:600;font-size:26px;margin-top:18px}
.s{font-size:19px;color:${t.muted};margin-top:6px}
</style><div class="b"><svg viewBox="0 0 120 120">${mark(t.rim)}</svg>
<div><div class="w">geode</div><div class="t">Crack open the good stuff.</div>
<div class="s">Reviewed videos for kids aged 10 to 14, in sessions that end.</div></div></div>`;

const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 960, height: 260 }, deviceScaleFactor: 2 });
for (const [name, t] of Object.entries(themes)) {
  await p.setContent(page(t));
  await p.evaluate(() => document.fonts.ready);
  await p.locator('.b').screenshot({ path: `${outDir}readme-banner-${name}.png`, omitBackground: true });
  console.log(`wrote docs/assets/readme-banner-${name}.png`);
}
await browser.close();
