/** Local calendar day as YYYY-MM-DD. Daily budgets reset at local midnight. */
export function localDay(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** "20:30" → minutes after midnight. */
export function parseClock(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) throw new Error(`Bad time: ${hhmm}`);
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) throw new Error(`Bad time: ${hhmm}`);
  return h * 60 + min;
}

/** True when `now` falls inside quiet hours. Handles ranges that cross midnight. */
export function isQuietTime(now: Date, quiet: { enabled: boolean; start: string; end: string }): boolean {
  if (!quiet.enabled) return false;
  const start = parseClock(quiet.start);
  const end = parseClock(quiet.end);
  if (start === end) return false;
  const t = now.getHours() * 60 + now.getMinutes();
  return start < end ? t >= start && t < end : t >= start || t < end;
}

/** "20:30" → "8:30 pm" for parents and read-aloud. */
export function formatClock(hhmm: string): string {
  const total = parseClock(hhmm);
  const h = Math.floor(total / 60);
  const m = total % 60;
  const suffix = h < 12 ? 'am' : 'pm';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

/** Whole minutes, never less than 1, for showing video lengths to kids. */
export function minutesOf(seconds: number): number {
  return Math.max(1, Math.round(seconds / 60));
}
