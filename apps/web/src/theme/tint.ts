import type { CSSProperties } from 'react';

/** A room's pale tint, plus a dark version with the same hue for dark mode. */
function darkTint(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255,
    g = ((n >> 8) & 255) / 255,
    b = (n & 255) / 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const hue = Math.round((h * 60 + 360) % 360);
  // Pale tints carry little saturation; give the dark version enough to stay recognisable.
  return `hsl(${hue} 32% 22%)`;
}

export const tintVars = (tint: string) => ({ '--tint': tint, '--tint-dark': darkTint(tint) }) as CSSProperties;
