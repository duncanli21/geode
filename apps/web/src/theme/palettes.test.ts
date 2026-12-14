import { describe, expect, it } from 'vitest';
import { DEFAULT_PALETTE } from '@geode/shared';
import { allPalettesCss, DEFAULT_PALETTE_ENTRY, PALETTES } from './palettes';

describe('colour themes', () => {
  it('starts on the same theme the settings use by default', () => {
    expect(DEFAULT_PALETTE_ENTRY.id).toBe(DEFAULT_PALETTE);
  });

  it('every theme lists every colour, in light and in dark', () => {
    // If a theme left a colour out, it would quietly borrow it from whichever theme the page
    // started on, and might fail the contrast checks.
    const names = Object.keys(DEFAULT_PALETTE_ENTRY.light).sort();
    for (const p of PALETTES) {
      expect(Object.keys(p.light).sort(), `${p.id} light`).toEqual(names);
      expect(Object.keys(p.dark).sort(), `${p.id} dark`).toEqual(names);
    }
  });

  it('makes a rule for each theme, with the default also on plain :root', () => {
    const css = allPalettesCss();
    for (const p of PALETTES) expect(css).toContain(`[data-palette='${p.id}']`);
    expect(css).toContain(":root,:root[data-palette='geode']{");
  });
});
