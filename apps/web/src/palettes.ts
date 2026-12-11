import type { PaletteId } from '@geode/shared';

/**
 * Colour themes. Each sets the colours that give the app its character, in light and dark.
 * Anything not listed (text, warnings, room tints) comes from styles.css.
 * Every theme must pass the accessibility checks in e2e/a11y.spec.ts in both modes.
 */
type Vars = Record<string, string>;

export interface Palette {
  id: PaletteId;
  name: string;
  light: Vars;
  dark: Vars;
}

const disks = (c: string[]) => Object.fromEntries(c.map((v, i) => [`--disk-${i + 1}`, v]));

export const PALETTES: Palette[] = [
  // Geode, the default: the brand colours from docs/brand.md. Stone and amethyst in light,
  // basalt and lilac in dark, with amber kept for small highlights.
  {
    id: 'geode',
    name: 'Geode',
    light: {
      '--bg': '#ede6da', '--card': '#fbf8f2', '--ink': '#1d1724', '--muted': '#4a4055', '--line': '#d9cfc0',
      '--accent': '#5b2fd1', '--accent-hover': '#4a23b0', '--on-accent': '#ffffff', '--accent-ink': '#4a23b0',
      '--accent-soft': '#e6dcf7', '--icon-ink': '#4a23b0', '--field-bg': '#fffdf9', '--field-line': '#a89c8a',
      '--stage': '#15111a', '--stage-muted': '#c9beda', '--peg-bg': '#f7f2ea', '--peg-rod': '#cbbfae',
      '--hint': '#b36b00', '--label-bg': 'rgba(251, 248, 242, 0.92)',
      ...disks(['#d9c7ff', '#b79cf0', '#9b74f7', '#6d3fe0', '#5b2fd1']),
    },
    dark: {
      '--bg': '#15111a', '--card': '#1e1826', '--ink': '#f3eef8', '--muted': '#c9beda', '--line': '#352c40',
      '--accent': '#b79cf0', '--accent-hover': '#cbb6f6', '--on-accent': '#15111a', '--accent-ink': '#d9c7ff',
      '--accent-soft': '#2a2233', '--icon-ink': '#d9c7ff', '--field-bg': '#120e17', '--field-line': '#6a5e78',
      '--stage': '#0d0a11', '--stage-muted': '#c9beda', '--peg-bg': '#1a1521', '--peg-rod': '#4a4055',
      '--hint': '#ffb340', '--label-bg': 'rgba(21, 17, 26, 0.88)',
      ...disks(['#5b2fd1', '#6d3fe0', '#9b74f7', '#b79cf0', '#d9c7ff']),
    },
  },
  // Calm needs no overrides: its colours are the base set in styles.css.
  { id: 'calm', name: 'Calm', light: {}, dark: {} },
  {
    id: 'ocean',
    name: 'Ocean',
    light: {
      '--bg': '#f2f5f9', '--line': '#d8e0ea', '--accent': '#1f5fa8', '--accent-hover': '#174a85', '--on-accent': '#ffffff',
      '--accent-ink': '#174a85', '--accent-soft': '#e3edf9', '--icon-ink': '#174a85', '--stage': '#12304f',
      ...disks(['#bcd3ee', '#8fb3e0', '#5f90cc', '#3a74b8', '#1f5fa8']),
    },
    dark: {
      '--bg': '#0d1520', '--card': '#152030', '--line': '#263548', '--accent': '#79b0f0', '--accent-hover': '#9cc5f5',
      '--on-accent': '#0a1a2e', '--accent-ink': '#b0d0f7', '--accent-soft': '#1a2f4a', '--icon-ink': '#c5dcf8',
      '--stage': '#08111c', '--peg-bg': '#111b29', '--field-bg': '#0b131d',
      ...disks(['#1f4f8a', '#2f68a8', '#4a86c6', '#73a6e0', '#a6c8f2']),
    },
  },
  {
    id: 'sunset',
    name: 'Sunset',
    light: {
      '--bg': '#faf4ef', '--line': '#ecdcd0', '--accent': '#b0432a', '--accent-hover': '#8e3420', '--on-accent': '#ffffff',
      '--accent-ink': '#8e3420', '--accent-soft': '#fbe6dc', '--icon-ink': '#8e3420', '--stage': '#3a1d14', '--peg-bg': '#fdf9f6',
      ...disks(['#f6cdb8', '#eea585', '#e07c58', '#c85b3a', '#b0432a']),
    },
    dark: {
      '--bg': '#1a1210', '--card': '#241a17', '--line': '#3d2c26', '--accent': '#f29a72', '--accent-hover': '#f6b494',
      '--on-accent': '#2a120a', '--accent-ink': '#f8c3a8', '--accent-soft': '#3d231a', '--icon-ink': '#fad3bf',
      '--stage': '#120b09', '--peg-bg': '#1f1613', '--field-bg': '#150e0c',
      ...disks(['#8e3420', '#b0432a', '#d06a46', '#ea9068', '#f6bfa3']),
    },
  },
  {
    id: 'galaxy',
    name: 'Galaxy',
    light: {
      '--bg': '#f5f3fa', '--line': '#e0dbee', '--accent': '#5b3fb0', '--accent-hover': '#47308c', '--on-accent': '#ffffff',
      '--accent-ink': '#47308c', '--accent-soft': '#ebe5fa', '--icon-ink': '#47308c', '--stage': '#231845', '--peg-bg': '#faf9fd',
      ...disks(['#d6cdf3', '#b5a5e8', '#9179d6', '#7458c3', '#5b3fb0']),
    },
    dark: {
      '--bg': '#120f1f', '--card': '#1b172c', '--line': '#2f2946', '--accent': '#b3a0f5', '--accent-hover': '#c7b9f8',
      '--on-accent': '#1a1033', '--accent-ink': '#d2c6fa', '--accent-soft': '#2a2148', '--icon-ink': '#dcd2fb',
      '--stage': '#0a0814', '--peg-bg': '#171327', '--field-bg': '#0e0b18',
      ...disks(['#47308c', '#5f45b5', '#7c63d2', '#9c88e8', '#c2b4f6']),
    },
  },
];

export const paletteById = (id: string) => PALETTES.find((p) => p.id === id) ?? PALETTES[0]!;

const block = (sel: string, vars: Vars) =>
  Object.keys(vars).length ? `${sel}{${Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';')}}` : '';

/**
 * CSS for a theme. `html:root` outranks the defaults in styles.css whatever order they load in.
 * Light, then dark when forced, then dark when the device asks for it.
 */
export function paletteCss(p: Palette): string {
  const dark = block("html:root[data-theme='dark']", p.dark);
  const sys = block("html:root:not([data-theme='light'])", p.dark);
  return block('html:root', p.light) + dark + (sys ? `@media (prefers-color-scheme: dark){${sys}}` : '');
}

/** Colours for drawing a theme's swatch, in the mode currently showing. */
export function swatch(p: Palette, dark: boolean) {
  const base = dark
    ? { bg: '#101719', card: '#182225', accent: '#6cc3b8', soft: '#1c3533' }
    : { bg: '#f4f5f2', card: '#ffffff', accent: '#2f6f6a', soft: '#e6f0ee' };
  const v = dark ? p.dark : p.light;
  return { bg: v['--bg'] ?? base.bg, card: v['--card'] ?? base.card, accent: v['--accent'] ?? base.accent, soft: v['--accent-soft'] ?? base.soft };
}
