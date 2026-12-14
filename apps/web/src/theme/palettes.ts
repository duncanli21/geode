import type { PaletteId } from '@geode/shared';
import brand from './brand/colors.json';

/**
 * Colour themes. This file is the one place the theme colours are written down.
 *
 * Each theme lists every colour that gives the app its character, in light and in dark.
 * The few colours that are the same in every theme (warnings, errors, text on the video
 * stage, room tints) are in styles.css.
 *
 * When the app is built, vite.config.ts turns this list into CSS rules such as
 * `[data-palette='ocean'] { --bg: ... }` and puts them in the page itself, so the right colours
 * are there before anything is drawn. Picking a theme only changes `data-palette` on <html>.
 *
 * The first theme (Geode) is the default: it also applies when no theme is picked yet.
 * Every theme must pass the accessibility checks in e2e/themes.spec.ts in both modes.
 */
type Vars = Record<string, string>;

export interface Palette {
  id: PaletteId;
  name: string;
  light: Vars;
  dark: Vars;
}

const disks = (c: string[]) => Object.fromEntries(c.map((v, i) => [`--disk-${i + 1}`, v]));

// Calm's full colour set. It was the app's first look, before Geode became the default.
// prettier-ignore
const CALM_LIGHT: Vars = {
  '--bg': '#f4f5f2', '--card': '#ffffff', '--ink': '#1f2a2e', '--muted': '#4f5f64', '--line': '#dce0da',
  '--accent': '#2f6f6a', '--accent-hover': '#234f4b', '--on-accent': '#ffffff', '--accent-ink': '#234f4b',
  '--accent-soft': '#e6f0ee', '--icon-ink': '#234f4b', '--field-bg': '#ffffff', '--field-line': '#b9c0b8',
  '--stage': '#1c3532', '--stage-muted': '#d9e4e2', '--peg-bg': '#fafbf9', '--peg-rod': '#c9cfc7',
  '--hint': '#b7791f', '--label-bg': 'rgba(255, 255, 255, 0.92)',
  ...disks(['#b5d6d1', '#8fbdb6', '#6aa79f', '#4f938b', '#2f6f6a']),
};
// prettier-ignore
const CALM_DARK: Vars = {
  '--bg': '#101719', '--card': '#182225', '--ink': '#e6ecea', '--muted': '#a7b4b2', '--line': '#2d3b3e',
  '--accent': '#6cc3b8', '--accent-hover': '#8ad3ca', '--on-accent': '#0b1b19', '--accent-ink': '#a9e1d9',
  '--accent-soft': '#1c3533', '--icon-ink': '#c4e8e2', '--field-bg': '#0f1618', '--field-line': '#4c5c5f',
  '--stage': '#0b1416', '--stage-muted': '#b9c8c6', '--peg-bg': '#141d20', '--peg-rod': '#3d4c4f',
  '--hint': '#e6ad52', '--label-bg': 'rgba(16, 23, 25, 0.88)',
  ...disks(['#2f6f6a', '#3f8a83', '#56a69d', '#7cc2b9', '#a9e1d9']),
};

// prettier-ignore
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
  // Calm: soft sage green. Ocean, Sunset and Galaxy start from Calm and change some colours.
  { id: 'calm', name: 'Calm', light: CALM_LIGHT, dark: CALM_DARK },
  {
    id: 'ocean',
    name: 'Ocean',
    light: {
      ...CALM_LIGHT,
      '--bg': '#f2f5f9', '--line': '#d8e0ea', '--accent': '#1f5fa8', '--accent-hover': '#174a85', '--on-accent': '#ffffff',
      '--accent-ink': '#174a85', '--accent-soft': '#e3edf9', '--icon-ink': '#174a85', '--stage': '#12304f',
      ...disks(['#bcd3ee', '#8fb3e0', '#5f90cc', '#3a74b8', '#1f5fa8']),
    },
    dark: {
      ...CALM_DARK,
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
      ...CALM_LIGHT,
      '--bg': '#faf4ef', '--line': '#ecdcd0', '--accent': '#b0432a', '--accent-hover': '#8e3420', '--on-accent': '#ffffff',
      '--accent-ink': '#8e3420', '--accent-soft': '#fbe6dc', '--icon-ink': '#8e3420', '--stage': '#3a1d14', '--peg-bg': '#fdf9f6',
      ...disks(['#f6cdb8', '#eea585', '#e07c58', '#c85b3a', '#b0432a']),
    },
    dark: {
      ...CALM_DARK,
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
      ...CALM_LIGHT,
      '--bg': '#f5f3fa', '--line': '#e0dbee', '--accent': '#5b3fb0', '--accent-hover': '#47308c', '--on-accent': '#ffffff',
      '--accent-ink': '#47308c', '--accent-soft': '#ebe5fa', '--icon-ink': '#47308c', '--stage': '#231845', '--peg-bg': '#faf9fd',
      ...disks(['#d6cdf3', '#b5a5e8', '#9179d6', '#7458c3', '#5b3fb0']),
    },
    dark: {
      ...CALM_DARK,
      '--bg': '#120f1f', '--card': '#1b172c', '--line': '#2f2946', '--accent': '#b3a0f5', '--accent-hover': '#c7b9f8',
      '--on-accent': '#1a1033', '--accent-ink': '#d2c6fa', '--accent-soft': '#2a2148', '--icon-ink': '#dcd2fb',
      '--stage': '#0a0814', '--peg-bg': '#171327', '--field-bg': '#0e0b18',
      ...disks(['#47308c', '#5f45b5', '#7c63d2', '#9c88e8', '#c2b4f6']),
    },
  },
];

/** The theme used before anyone picks one. Must match DEFAULT_PALETTE in packages/shared. */
export const DEFAULT_PALETTE_ENTRY = PALETTES[0]!;

export const paletteById = (id: string) => PALETTES.find((p) => p.id === id) ?? DEFAULT_PALETTE_ENTRY;

// prettier-ignore
const rule = (selectors: string[], vars: Vars) =>
  `${selectors.join(',')}{${Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';')}}`;

/**
 * The CSS for every theme, put into index.html when the app is built (see vite.config.ts).
 *
 * The default theme also applies to plain `:root`, so a first visit gets Geode straight away.
 * The order matters: light rules first, then forced dark, then dark when the device asks for it.
 * A rule that names a theme (`[data-palette='calm']`) always beats one that does not.
 */
export function allPalettesCss(): string {
  // The logo's rim is the same in every theme: dark on light screens, stone on dark ones.
  const light = [rule([':root'], { '--logo-rim': brand.rimDark })];
  const dark = [rule([":root[data-theme='dark']"], { '--logo-rim': brand.stone })];
  const deviceDark = [rule([":root:not([data-theme='light'])"], { '--logo-rim': brand.stone })];
  for (const p of PALETTES) {
    const isDefault = p === DEFAULT_PALETTE_ENTRY;
    const named = `[data-palette='${p.id}']`;
    light.push(rule(isDefault ? [':root', `:root${named}`] : [`:root${named}`], p.light));
    dark.push(
      rule(
        isDefault
          ? [":root[data-theme='dark']", `:root[data-theme='dark']${named}`]
          : [`:root[data-theme='dark']${named}`],
        p.dark,
      ),
    );
    deviceDark.push(
      rule(
        isDefault
          ? [":root:not([data-theme='light'])", `:root:not([data-theme='light'])${named}`]
          : [`:root:not([data-theme='light'])${named}`],
        p.dark,
      ),
    );
  }
  return [...light, ...dark, `@media (prefers-color-scheme: dark){${deviceDark.join('')}}`].join('\n');
}

/** Colours for drawing a theme's swatch, in the mode currently showing. */
export function swatch(p: Palette, dark: boolean) {
  const v = dark ? p.dark : p.light;
  return { bg: v['--bg']!, card: v['--card']!, accent: v['--accent']!, soft: v['--accent-soft']! };
}
