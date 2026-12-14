/**
 * Long videos in parts. A catalog video can list `parts`; each part becomes its own pickable item
 * in a room, played with the official player's start and end times. Its id is the video's id plus
 * "#" and the part's number, counting from 1, like "yt:abc123def45#2". Watch history and saved
 * positions use these ids, so each part is remembered on its own.
 */
import type { VideoEntry, VideoPart } from './types';

/** The shortest part allowed: the same 3 minutes as the shortest video. */
export const PART_MIN_S = 180;

/**
 * The longest part allowed: the shortest session a parent can choose (30 minutes, the first of
 * LIMITS.maxSessionMinutes), so every part always fits. Written out here rather than read from
 * LIMITS so this file doesn't need settings.ts; a test checks the two agree.
 */
export const PART_MAX_S = 30 * 60;

/** Where a part sits in its video. `number` counts from 1. */
export interface PartInfo {
  number: number;
  count: number;
  title: string;
  start_s: number;
  end_s: number;
}

/**
 * Something a kid can pick: a whole video, or one part of a video. For a part, `id` is the part's
 * own id, `title` says which part it is, and `duration_s` is the part's length.
 */
export type PlayItem = VideoEntry & { part?: PartInfo };

/** "yt:abc" and 2 → "yt:abc#2". */
export function partItemId(videoId: string, partNumber: number): string {
  return `${videoId}#${partNumber}`;
}

/** "yt:abc#2" → { videoId: "yt:abc", part: 2 }. A whole video's id has no part. */
export function splitItemId(id: string): { videoId: string; part?: number } {
  const m = /^(.*)#(\d+)$/.exec(id);
  return m ? { videoId: m[1]!, part: Number(m[2]) } : { videoId: id };
}

/** A video with parts gives one item per part; any other video is one item, itself. */
export function playItems(video: VideoEntry): PlayItem[] {
  const { parts, ...whole } = video;
  if (!parts?.length) return [video];
  return parts.map((p, i) => ({
    ...whole,
    id: partItemId(video.id, i + 1),
    title: `${video.title}, part ${i + 1} of ${parts.length}`,
    duration_s: p.end_s - p.start_s,
    part: { number: i + 1, count: parts.length, title: p.title, start_s: p.start_s, end_s: p.end_s },
  }));
}

/** The stretch of the video an item plays, in seconds: the part, or the whole video. */
export function playRange(item: PlayItem): { start: number; end: number } {
  return item.part ? { start: item.part.start_s, end: item.part.end_s } : { start: 0, end: item.duration_s };
}

/**
 * Problems with a video's parts, in plain words, or [] when they are fine. Parts must start at
 * 0:00, follow straight on from each other (in order, no overlaps, no gaps), end at the end of
 * the video, and each be 3 to 30 minutes long.
 */
export function checkParts(parts: VideoPart[], durationS: number): string[] {
  const problems: string[] = [];
  if (parts.length < 2) problems.push('a video with parts needs at least 2');
  let expected = 0;
  parts.forEach((p, i) => {
    const at = `part ${i + 1}`;
    if (p.start_s !== expected) {
      problems.push(
        p.start_s < expected
          ? `${at} starts at ${p.start_s} s, before the part before it ends (${expected} s)`
          : `${at} starts at ${p.start_s} s, leaving a gap after ${expected} s`,
      );
    }
    const length = p.end_s - p.start_s;
    if (length <= 0) problems.push(`${at} ends before it starts`);
    else if (length < PART_MIN_S)
      problems.push(`${at} is ${length} s long; parts must be at least ${PART_MIN_S} s (3 minutes)`);
    else if (length > PART_MAX_S)
      problems.push(`${at} is ${length} s long; parts must be at most ${PART_MAX_S} s (30 minutes)`);
    expected = p.end_s;
  });
  if (parts.length && expected !== durationS) {
    problems.push(
      `the last part ends at ${expected} s but the video is ${durationS} s long; parts must cover the whole video`,
    );
  }
  return problems;
}
