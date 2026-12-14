/**
 * Picking up where you left off. When a kid stops a video (or a part of one) partway, the app
 * remembers the position on the device and starts there next time, with a "Start over" button.
 * Positions are kept by item id, so each part of a long video has its own (see parts.ts).
 * They stay on the device, and a parent's "Clear history" clears them too.
 */

/** A position is only remembered more than this many seconds in, and more than this many before the end. */
export const RESUME_MARGIN_S = 30;

/** At most this many positions are kept, newest first, so storage never grows without limit. */
export const RESUME_LIMIT = 100;

/** Where a video was stopped (`s`, seconds from the start of the whole video) and when (`at`, ms since 1970). */
export interface ResumePoint {
  s: number;
  at: number;
}

/** Saved positions by item id. */
export type ResumeMap = Record<string, ResumePoint>;

/**
 * Whether a position is worth remembering: more than 30 seconds after `start` and more than 30
 * seconds before `end`. Near the start there is little to skip; near the end it's as good as done.
 */
export function worthResuming(positionS: number, start: number, end: number): boolean {
  return Number.isFinite(positionS) && positionS > start + RESUME_MARGIN_S && positionS < end - RESUME_MARGIN_S;
}

/** Forgets the position for one item. Gives back the same map when there was nothing to forget. */
export function forgetPosition(map: ResumeMap, id: string): ResumeMap {
  if (!(id in map)) return map;
  const next = { ...map };
  delete next[id];
  return next;
}

/**
 * The kid stopped an item at `positionS`. Remembers it if it is worth resuming, and otherwise
 * forgets any older position for the item, so a video stopped near its end starts from the top.
 */
export function rememberPosition(
  map: ResumeMap,
  id: string,
  positionS: number,
  start: number,
  end: number,
  now: Date,
): ResumeMap {
  if (!worthResuming(positionS, start, end)) return forgetPosition(map, id);
  const next: ResumeMap = { ...forgetPosition(map, id), [id]: { s: Math.floor(positionS), at: now.getTime() } };
  // Keep only the newest positions.
  const ids = Object.keys(next).sort((a, b) => next[b]!.at - next[a]!.at);
  for (const old of ids.slice(RESUME_LIMIT)) delete next[old];
  return next;
}

/**
 * Where to start an item: its saved position when there is one still worth resuming (the catalog
 * may have changed the item's start or end since), otherwise null, meaning the start.
 */
export function resumePosition(map: ResumeMap, id: string, start: number, end: number): number | null {
  const saved = map[id];
  return saved && worthResuming(saved.s, start, end) ? saved.s : null;
}

/** Keeps only well-formed positions from storage. */
export function cleanResume(saved: unknown): ResumeMap {
  if (typeof saved !== 'object' || saved === null || Array.isArray(saved)) return {};
  const clean: ResumeMap = {};
  const entries = Object.entries(saved as Record<string, unknown>)
    .filter((e): e is [string, ResumePoint] => {
      const p = e[1] as ResumePoint | null;
      return typeof p === 'object' && p !== null && Number.isFinite(p.s) && p.s >= 0 && Number.isFinite(p.at);
    })
    .sort((a, b) => b[1].at - a[1].at)
    .slice(0, RESUME_LIMIT);
  for (const [id, { s, at }] of entries) clean[id] = { s, at };
  return clean;
}
