/** Local calendar day as YYYY-MM-DD. Daily budgets reset at local midnight. */
export function localDay(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * A YYYY-MM-DD day (from localDay) as a plain counting number: days since 1 January 1970.
 * The next day is always one more, wherever the device is and whatever the clocks did,
 * so it's handy for "a different one each day, the same one all day". Gives 0 for text
 * that isn't a day, so callers never get a broken number.
 */
export function dayNumber(day: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return 0;
  // Counted on the UTC calendar only so summer-time changes can't shift it; the date itself is local.
  return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000);
}

/** "20:30" → minutes after midnight, or null when it isn't a real time like "25:00" or "abc". */
export function readClock(hhmm: unknown): number | null {
  if (typeof hhmm !== 'string') return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

/** True for a real "HH:MM" time. */
export function isValidClock(hhmm: unknown): hhmm is string {
  return readClock(hhmm) !== null;
}

/** "20:30" → minutes after midnight. Throws on a bad time; use readClock where that could happen. */
export function parseClock(hhmm: string): number {
  const total = readClock(hhmm);
  if (total === null) throw new Error(`Bad time: ${hhmm}`);
  return total;
}

/**
 * True when `now` falls inside quiet hours. Handles ranges that cross midnight.
 * Start and end the same means there is no quiet window.
 *
 * If a saved time is broken (it shouldn't be: settings are repaired when they load), this
 * answers "quiet" rather than crashing. For a kids app, wrongly pausing videos is the safer
 * mistake: a parent notices and fixes the times in Settings, while wrongly allowing videos at
 * night would quietly remove a limit the parent set.
 */
export function isQuietTime(now: Date, quiet: { enabled: boolean; start: string; end: string }): boolean {
  if (!quiet.enabled) return false;
  const start = readClock(quiet.start);
  const end = readClock(quiet.end);
  if (start === null || end === null) return true;
  if (start === end) return false;
  const t = now.getHours() * 60 + now.getMinutes();
  return start < end ? t >= start && t < end : t >= start || t < end;
}

/** "20:30" → "8:30 pm" for parents and read-aloud. A broken time is shown as it is instead of crashing. */
export function formatClock(hhmm: string): string {
  const total = readClock(hhmm);
  if (total === null) return String(hhmm);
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

/** A place in a video, like YouTube writes it: 905 → "15:05", 3723 → "1:02:03". */
export function formatPosition(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
