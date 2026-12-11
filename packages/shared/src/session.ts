import type { Settings, VideoEntry } from './types';
import { isQuietTime, localDay } from './time';

/** What the home screen can offer right now. */
export type Availability = 'ok' | 'quiet' | 'out';

export function sessionsLeft(sessionsPerDay: number, usedToday: number): number {
  return Math.max(0, sessionsPerDay - usedToday);
}

export function availability(
  now: Date,
  settings: Pick<Settings, 'quietHours' | 'sessionsPerDay'>,
  usedToday: number,
): Availability {
  if (isQuietTime(now, settings.quietHours)) return 'quiet';
  if (sessionsLeft(settings.sessionsPerDay, usedToday) === 0) return 'out';
  return 'ok';
}

export type AddCheck = { ok: true } | { ok: false; reason: 'full' | 'too-long' | 'already' };

/** Can this video join the session being picked? */
export function canAddVideo(
  picked: Pick<VideoEntry, 'id' | 'duration_s'>[],
  video: Pick<VideoEntry, 'id' | 'duration_s'>,
  settings: Pick<Settings, 'videosPerSession' | 'maxSessionMinutes'>,
): AddCheck {
  if (picked.some((p) => p.id === video.id)) return { ok: false, reason: 'already' };
  if (picked.length >= settings.videosPerSession) return { ok: false, reason: 'full' };
  const total = picked.reduce((a, p) => a + p.duration_s, 0) + video.duration_s;
  if (total > settings.maxSessionMinutes * 60) return { ok: false, reason: 'too-long' };
  return { ok: true };
}

export function totalSeconds(videos: Pick<VideoEntry, 'duration_s'>[]): number {
  return videos.reduce((a, v) => a + v.duration_s, 0);
}

export type SessionPhase = 'playing' | 'paused' | 'done';

export interface ActiveSession {
  roomId: string;
  videoIds: string[];
  /** Index of the video playing now, or the one just finished while paused. */
  index: number;
  phase: SessionPhase;
  startedAt: number;
  /** Day the session counts against. */
  day: string;
  /** Whether the kid already had a puzzle on the current pause. One per pause, never two in a row. */
  puzzleUsedThisPause: boolean;
  /** Whether this session has been counted against the daily budget. */
  counted: boolean;
}

export function startSession(roomId: string, videoIds: string[], now: Date): ActiveSession {
  if (videoIds.length === 0) throw new Error('A session needs at least one video');
  return {
    roomId,
    videoIds: [...videoIds],
    index: 0,
    phase: 'playing',
    startedAt: now.getTime(),
    day: localDay(now),
    puzzleUsedThisPause: false,
    counted: false,
  };
}

/** The player reported the end of the current video. Never starts another video by itself. */
export function finishVideo(s: ActiveSession): ActiveSession {
  if (s.phase !== 'playing') return s;
  const isLast = s.index >= s.videoIds.length - 1;
  return { ...s, phase: isLast ? 'done' : 'paused', puzzleUsedThisPause: false };
}

export function minutesElapsed(s: ActiveSession, now: Date): number {
  return (now.getTime() - s.startedAt) / 60000;
}

/** Why "Watch next" is not offered, if it isn't. */
export type ContinueBlock = null | 'last-video' | 'time-up' | 'quiet';

export function continueBlock(
  s: ActiveSession,
  now: Date,
  settings: Pick<Settings, 'maxSessionMinutes' | 'quietHours'>,
): ContinueBlock {
  if (s.index >= s.videoIds.length - 1) return 'last-video';
  if (isQuietTime(now, settings.quietHours)) return 'quiet';
  if (minutesElapsed(s, now) >= settings.maxSessionMinutes) return 'time-up';
  return null;
}

/** Only ever called from the kid tapping "Watch next". */
export function watchNext(
  s: ActiveSession,
  now: Date,
  settings: Pick<Settings, 'maxSessionMinutes' | 'quietHours'>,
): ActiveSession {
  if (s.phase !== 'paused') return s;
  if (continueBlock(s, now, settings)) return { ...s, phase: 'done' };
  return { ...s, index: s.index + 1, phase: 'playing', puzzleUsedThisPause: false };
}

export function endSession(s: ActiveSession): ActiveSession {
  return { ...s, phase: 'done' };
}

export function markPuzzleUsed(s: ActiveSession): ActiveSession {
  return { ...s, puzzleUsedThisPause: true };
}

/** Number of videos the kid actually reached (watched or started). */
export function videosReached(s: ActiveSession): number {
  return Math.min(s.index + 1, s.videoIds.length);
}

/**
 * Where to jump when playback is inside a creator's sponsor segment, or null.
 * Only creator sponsor reads listed in the catalog; YouTube's own ads are never touched.
 */
export function sponsorSkipTarget(currentS: number, segments: { start_s: number; end_s: number }[]): number | null {
  // Ignore the last half second so a seek that lands just short doesn't loop.
  const seg = segments.find((s) => currentS >= s.start_s && currentS < s.end_s - 0.5);
  return seg ? seg.end_s : null;
}
