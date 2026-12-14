// The Geode mark as SVG markup, for make-icons.mjs and make-readme-banner.mjs.
// The shapes live in src/theme/brand/mark.json, which the app's Logo component also draws from.
import { readFileSync } from 'node:fs';

const shapes = JSON.parse(readFileSync(new URL('../src/theme/brand/mark.json', import.meta.url), 'utf8'));

// The brand colours (stone, basalt, the icon purple and so on), written down once in
// src/theme/brand/colors.json. The app's build settings (vite.config.ts) read the same file.
export const brand = JSON.parse(readFileSync(new URL('../src/theme/brand/colors.json', import.meta.url), 'utf8'));

const draw = (list, colours) =>
  list
    .map((s) => {
      const fill = colours[s.fill] ?? s.fill;
      const outline = s.outline ? ` stroke="${fill}" stroke-width="${s.outline}" stroke-linejoin="round"` : '';
      return s.d ? `<path d="${s.d}" fill="${fill}"/>` : `<polygon points="${s.points}" fill="${fill}"${outline}/>`;
    })
    .join('');

// The full mark on a 120×120 grid: a rim, a lilac crystal ring, a dark hollow,
// a play-button crystal in three facets and an amber sparkle.
// rim: brand.stone on dark backgrounds, brand.rimDark on light ones.
export const mark = (rim) => draw(shapes.full, { rim });

// The one-colour mark for small sizes: the stone shape with a plain play button cut out.
// background: the colour behind the mark, which shows through the play button.
export const smallMark = (rim, background) => draw(shapes.small, { rim, background });
