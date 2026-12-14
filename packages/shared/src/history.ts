/**
 * Watch history: which videos the kid has watched, and when. It stays on the device, like
 * everything else. Rooms use it to put unwatched videos first, the kid's Watched shelf lists
 * it, and parents see it, with dates, in settings.
 *
 * A part of a long video is recorded under its own id ("yt:abc#2", see parts.ts), so each part
 * counts as watched on its own.
 */
import { splitItemId } from './parts';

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
    .filter(
      (r): r is WatchRecord =>
        typeof r === 'object' &&
        r !== null &&
        typeof (r as WatchRecord).id === 'string' &&
        Number.isFinite((r as WatchRecord).at),
    )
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
 *
 * Parts of a long video are listed one by one. When some parts of a video are watched and some
 * aren't, its next unwatched part comes first, just before the most recently watched part: the
 * one after the furthest part watched, or else the first one not watched yet.
 */
export function watchedShelf<T extends { id: string }>(history: WatchRecord[], allowed: T[]): T[] {
  const byId = new Map(allowed.map((v) => [v.id, v]));
  // The parts of each video, in order, by the video's own id.
  const partsOf = new Map<string, { number: number; item: T }[]>();
  for (const v of allowed) {
    const { videoId, part } = splitItemId(v.id);
    if (part === undefined) continue;
    const list = partsOf.get(videoId) ?? [];
    if (!list.some((p) => p.number === part)) list.push({ number: part, item: v });
    partsOf.set(videoId, list);
  }
  for (const list of partsOf.values()) list.sort((a, b) => a.number - b.number);

  const watched = watchedIds(history);
  const nextPart = (id: string): T | undefined => {
    const list = partsOf.get(splitItemId(id).videoId);
    if (!list) return undefined;
    const furthest = Math.max(...list.filter((p) => watched.has(p.item.id)).map((p) => p.number));
    const unwatched = list.filter((p) => !watched.has(p.item.id));
    return (unwatched.find((p) => p.number > furthest) ?? unwatched[0])?.item;
  };

  const seen = new Set<string>();
  const shelf: T[] = [];
  const add = (v: T) => {
    if (seen.has(v.id)) return;
    seen.add(v.id);
    shelf.push(v);
  };
  for (const r of history) {
    const v = byId.get(r.id);
    if (!v) continue;
    const next = nextPart(r.id);
    if (next) add(next);
    add(v);
  }
  return shelf;
}
