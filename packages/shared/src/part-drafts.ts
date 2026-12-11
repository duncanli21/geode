/**
 * Drafting parts for a long video, for the add-a-video and shortlist tools. A video over 30
 * minutes (the shortest session) gets parts of about 10 to 25 minutes, split where the creator's
 * own chapters begin. With no usable chapters it is split evenly at about 15-minute marks, with a
 * review note saying the breaks need checking. A person checks every draft before approving it.
 */
import type { VideoPart } from './types';
import { PART_MAX_S } from './parts';

/** One chapter from a video's description: where it starts and what the creator called it. */
export interface Chapter {
  start_s: number;
  title: string;
}

/** Parts aim to be this long: about 10 to 25 minutes. */
const AIM_MIN_S = 10 * 60;
const AIM_MAX_S = 25 * 60;
/** Evenly split parts are about this long. */
const EVEN_PART_S = 15 * 60;
/** Part titles follow the catalog's 60-character limit. */
const PART_TITLE_MAX = 60;

/** Review note left on evenly split parts. It says TODO, so the video can't be approved until a person checks. */
export const EVEN_SPLIT_NOTE =
  'TODO: the part breaks were split evenly, not at natural breaks in the video. Watch it, move each break to a sensible point, give each part a calm title, then remove this note.';

/** Review note left on parts drafted from chapters. */
export const CHAPTER_SPLIT_NOTE = "Parts drafted from the creator's chapters. Check the breaks and part titles while watching.";

/** "1:02:03" or "12:34" → seconds. */
function clockToSeconds(text: string): number {
  return text.split(':').reduce((total, n) => total * 60 + Number(n), 0);
}

/** A timestamp like 0:00, 12:34 or 1:02:03, at the start or end of a line, with the chapter's name beside it. */
const AT_START = /^[\s\-*•▶►]*[([]?((?:\d{1,2}:)?\d{1,2}:\d{2})[)\]]?\s*(?:[-–—:|.]\s*)?(.+)$/;
const AT_END = /^[\s\-*•▶►]*(.+?)\s*(?:[-–—:|]\s*)?[([]?((?:\d{1,2}:)?\d{1,2}:\d{2})[)\]]?\s*$/;

/**
 * Reads the chapter list from a video's description, the way YouTube does: one timestamp per
 * line, the first at 0:00, at least three, in order, each at least 10 seconds long. Anything else
 * isn't a chapter list, and gives [].
 */
export function parseChapters(description: string): Chapter[] {
  const chapters: Chapter[] = [];
  for (const line of description.split(/\r?\n/)) {
    let m = AT_START.exec(line);
    let at: string | undefined;
    let title: string | undefined;
    if (m) [at, title] = [m[1], m[2]];
    else if ((m = AT_END.exec(line))) [title, at] = [m[1], m[2]];
    if (!at || !title?.trim()) continue;
    chapters.push({ start_s: clockToSeconds(at), title: title.trim() });
  }
  if (chapters.length < 3 || chapters[0]!.start_s !== 0) return [];
  for (let i = 1; i < chapters.length; i++) {
    if (chapters[i]!.start_s < chapters[i - 1]!.start_s + 10) return [];
  }
  return chapters;
}

/** Cuts a part title to the catalog's limit, at a word boundary where it can. */
function partTitle(text: string): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= PART_TITLE_MAX) return t;
  const cut = t.slice(0, PART_TITLE_MAX + 1);
  const space = cut.lastIndexOf(' ');
  return (space > 20 ? cut.slice(0, space) : t.slice(0, PART_TITLE_MAX)).replace(/[\s\-–—|:,(]+$/, '');
}

/**
 * Groups chapters into parts of 10 to 25 minutes, as few parts as possible, and as even as the
 * chapter starts allow. Gives null when no grouping keeps every part in that range.
 */
function groupChapters(durationS: number, chapters: Chapter[]): VideoPart[] | null {
  // Every place a part could start or end: the start of the video, each chapter, and the end.
  const cuts = [...new Set([0, ...chapters.map((c) => c.start_s).filter((s) => s > 0 && s < durationS), durationS])].sort((a, b) => a - b);
  const last = cuts.length - 1;
  for (let count = Math.max(2, Math.ceil(durationS / AIM_MAX_S)); count <= Math.floor(durationS / AIM_MIN_S); count++) {
    const aim = durationS / count;
    // best[k][j]: the smallest total of squared differences from `aim` for k parts ending at cuts[j].
    const best = Array.from({ length: count + 1 }, () => new Array<number>(cuts.length).fill(Infinity));
    const from = Array.from({ length: count + 1 }, () => new Array<number>(cuts.length).fill(-1));
    best[0]![0] = 0;
    for (let k = 1; k <= count; k++) {
      for (let j = 1; j <= last; j++) {
        for (let i = 0; i < j; i++) {
          const length = cuts[j]! - cuts[i]!;
          if (length < AIM_MIN_S || length > AIM_MAX_S || best[k - 1]![i] === Infinity) continue;
          const cost = best[k - 1]![i]! + (length - aim) ** 2;
          if (cost < best[k]![j]!) {
            best[k]![j] = cost;
            from[k]![j] = i;
          }
        }
      }
    }
    if (best[count]![last] === Infinity) continue;
    // Walk back from the end to find where each part starts.
    const bounds = [last];
    for (let k = count, j = last; k > 0; k--) {
      j = from[k]![j]!;
      bounds.unshift(j);
    }
    return bounds.slice(0, -1).map((b, i) => {
      const start = cuts[b]!;
      // A part is named after the chapter it starts with.
      const chapter = [...chapters].reverse().find((c) => c.start_s <= start);
      return { title: partTitle(chapter?.title ?? `Part ${i + 1}`), start_s: start, end_s: cuts[bounds[i + 1]!]! };
    });
  }
  return null;
}

/** Splits a video evenly into parts of about 15 minutes. */
function evenParts(durationS: number): VideoPart[] {
  const count = Math.max(2, Math.round(durationS / EVEN_PART_S));
  return Array.from({ length: count }, (_, i) => ({
    title: `Part ${i + 1}`,
    start_s: Math.round((i * durationS) / count),
    end_s: Math.round(((i + 1) * durationS) / count),
  }));
}

/**
 * Draft parts for a video, or null when it is 30 minutes or shorter and needs none. Uses the
 * chapters in the description when they can be grouped into 10 to 25-minute parts; otherwise
 * splits evenly. `note` goes in the entry's review_notes.
 */
export function draftParts(durationS: number, description: string): { parts: VideoPart[]; note: string } | null {
  if (durationS <= PART_MAX_S) return null;
  const fromChapters = groupChapters(durationS, parseChapters(description));
  if (fromChapters) return { parts: fromChapters, note: CHAPTER_SPLIT_NOTE };
  return { parts: evenParts(durationS), note: EVEN_SPLIT_NOTE };
}
