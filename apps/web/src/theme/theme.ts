import type { PaletteId, ThemeSetting } from '@geode/shared';
import { paletteById } from './palettes';

/**
 * Remembered outside IndexedDB so the small script in index.html can apply it before the app
 * loads (no flash of the wrong colours). Holds only two words: `{ mode, palette }`, for example
 * `{ "mode": "dark", "palette": "ocean" }`. The colours themselves are already in the page.
 *
 * Older versions stored `{ mode, css }`, with the theme's whole CSS. index.html ignores the `css`
 * part, and the next call to applyTheme replaces the saved value with the new form.
 */
export const THEME_KEY = 'geode-theme';

/** Tells the browser the page's background colour, for the bar around the page on phones. */
function setThemeColor(paletteId: PaletteId) {
  const p = paletteById(paletteId);
  const bg = (isDarkNow() ? p.dark : p.light)['--bg']!;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', bg));
}

/** Applies light/dark and the colour theme. Returns a cleanup that stops following the device. */
export function applyTheme(mode: ThemeSetting, paletteId: PaletteId): () => void {
  const root = document.documentElement;
  if (mode === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', mode);
  root.dataset.palette = paletteId;

  try {
    localStorage.setItem(THEME_KEY, JSON.stringify({ mode, palette: paletteId }));
  } catch {
    /* storage blocked; the theme still applies once settings load */
  }
  const follow = () => setThemeColor(paletteId);
  follow();
  const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
  mq?.addEventListener?.('change', follow);
  return () => mq?.removeEventListener?.('change', follow);
}

export const isDarkNow = () =>
  document.documentElement.dataset.theme === 'dark' ||
  (document.documentElement.dataset.theme !== 'light' && Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches));
