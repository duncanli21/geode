import type { PaletteId, ThemeSetting } from '@curio/shared';
import { paletteById, paletteCss } from './palettes';

/**
 * Remembered outside IndexedDB so index.html can apply it before the app loads (no flash).
 * Holds the light/dark choice and the theme's CSS.
 */
export const THEME_KEY = 'curio-theme';

function setThemeColor() {
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', bg || '#f4f5f2'));
}

/** Applies light/dark and the colour theme. Returns a cleanup that stops following the device. */
export function applyTheme(mode: ThemeSetting, paletteId: PaletteId): () => void {
  const root = document.documentElement;
  if (mode === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', mode);

  const css = paletteCss(paletteById(paletteId));
  let el = document.getElementById('curio-palette') as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement('style');
    el.id = 'curio-palette';
    document.head.appendChild(el);
  }
  el.textContent = css;
  root.dataset.palette = paletteId;

  try {
    localStorage.setItem(THEME_KEY, JSON.stringify({ mode, css }));
  } catch {
    /* storage blocked; the theme still applies once settings load */
  }
  setThemeColor();
  const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
  mq?.addEventListener?.('change', setThemeColor);
  return () => mq?.removeEventListener?.('change', setThemeColor);
}

export const isDarkNow = () =>
  document.documentElement.dataset.theme === 'dark' ||
  (document.documentElement.dataset.theme !== 'light' && Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches));
