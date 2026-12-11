/**
 * Watch history: which videos the kid has watched, and when. It stays on the device, like
 * everything else. Rooms use it to put unwatched videos first, the kid's Watched shelf lists
 * it, and parents see it, with dates, in settings.
 */

/** One watch. `at` is when the video ended or was stopped, in ms since 1970. */
export interface WatchRecord {
  id: string;
  at: number;
}

/** Oldest watches beyond this are dropped, so storage never grows without limit. */
export const HISTORY_LIMIT = 500;

/** Adds a watch to the front of the history (newest first). */
export function recordWatch(history: WatchRecord[], id: string, now: Date): WatchRecord[] {
  return [{ id, at: now.getTime() }, ...history].slice(0, HISTORY_LIMIT);
}

/** Keeps only well-formed records from storage, newest first, and no more than the limit. */
export function cleanHistory(saved: unknown): WatchRecord[] {
  if (!Array.isArray(saved)) return [];
  return saved
    .filter((r): r is WatchRecord =>
      typeof r === 'object' && r !== null && typeof (r as WatchRecord).id === 'string' && Number.isFinite((r as WatchRecord).at))
    .map(({ id, at }) => ({ id, at }))
    .sort((a, b) => b.at - a.at)
    .slice(0, HISTORY_LIMIT);
}

export function watchedIds(history: WatchRecord[]): Set<string> {
  return new Set(history.map((r) => r.id));
}

/** Unwatched videos first, then watched ones. Each group keeps its order. */
export function unwatchedFirst<T extends { id: string }>(videos: T[], watched: Set<string>): T[] {
  return [...videos.filter((v) => !watched.has(v.id)), ...videos.filter((v) => watched.has(v.id))];
}

/**
 * The kid's Watched shelf: each watched video once, most recently watched first, and only
 * videos the kid may still see (`allowed`), so a room a parent turned off stays off.
 */
export function watchedShelf<T extends { id: string }>(history: WatchRecord[], allowed: T[]): T[] {
  const byId = new Map(allowed.map((v) => [v.id, v]));
  const seen = new Set<string>();
  const shelf: T[] = [];
  for (const r of history) {
    const v = byId.get(r.id);
    if (v && !seen.has(r.id)) {
      seen.add(r.id);
      shelf.push(v);
    }
  }
  return shelf;
}
