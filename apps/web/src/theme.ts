import type { ThemeSetting } from '@kids-video/shared';

/** Remembered outside IndexedDB so index.html can apply it before the app loads (no flash). */
export const THEME_KEY = 'kids-video-theme';

function setThemeColor() {
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', bg || '#f4f5f2'));
}

/** Applies the parent's choice. Returns a cleanup that stops following the device. */
export function applyTheme(theme: ThemeSetting): () => void {
  const root = document.documentElement;
  if (theme === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* storage blocked; the theme still applies once settings load */
  }
  setThemeColor();
  const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
  mq?.addEventListener?.('change', setThemeColor);
  return () => mq?.removeEventListener?.('change', setThemeColor);
}
