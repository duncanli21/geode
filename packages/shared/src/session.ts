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

/** How long a long-watch session can run, in minutes: long enough for a full documentary. */
export const LONG_WATCH_MINUTES = 90;

/**
 * Whether the session about to start is a long watch: the parent turned it on for today (every
 * day, or Saturdays and Sundays for "weekends") and no session has been used yet today. Only the
 * day's first session can be one; the daily count, quiet hours and pauses all still apply.
 */
export function longWatchToday(now: Date, settings: Pick<Settings, 'longWatch'>, usedToday: number): boolean {
  if (usedToday > 0) return false;
  if (settings.longWatch === 'every-day') return true;
  const weekday = now.getDay();
  return settings.longWatch === 'weekends' && (weekday === 0 || weekday === 6);
}

/** The longest the session about to start can run, in minutes: 90 for a long watch, or the parent's limit. */
export function sessionMinutes(
  now: Date,
  settings: Pick<Settings, 'longWatch' | 'maxSessionMinutes'>,
  usedToday: number,
): number {
  return longWatchToday(now, settings, usedToday)
    ? Math.max(LONG_WATCH_MINUTES, settings.maxSessionMinutes)
    : settings.maxSessionMinutes;
}

export type AddCheck = { ok: true } | { ok: false; reason: 'full' | 'too-long' | 'already' };

/**
 * Can this video join the session being picked? `maxSessionMinutes` is the limit for this
 * session (see sessionMinutes), which is longer for a long watch.
 */
export function canAddVideo(
  picked: Pick<VideoEntry, 'id' | 'duration_s'>[],
  video: Pick<VideoEntry, 'id' | 'duration_s'>,
  settings: { videosPerSession: number; maxSessionMinutes: number },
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
  /**
   * The longest this session can run, in minutes, fixed when it starts (see sessionMinutes).
   * Sessions saved before long watches existed don't have it and use the parent's limit.
   */
  maxMinutes?: number;
  /**
   * Time a follow-along video (like a draw-along) spent paused so far, in milliseconds. It doesn't
   * count against the session's time, up to PAUSE_ALLOWANCE_MINUTES (see pausedMinutes).
   */
  videoPausedMs?: number;
  /** When the follow-along video playing now was paused, if it is paused right now. */
  videoPausedAt?: number;
}

/** `maxMinutes` is this session's limit (see sessionMinutes); leave it out to use the parent's limit. */
export function startSession(roomId: string, videoIds: string[], now: Date, maxMinutes?: number): ActiveSession {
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
    ...(maxMinutes ? { maxMinutes } : {}),
  };
}

/**
 * The player reported the end of the current video. Never starts another video by itself. If a
 * follow-along video was paused when it ended (the kid pressed Stop), the pause up to `now` is
 * kept off the clock too.
 */
export function finishVideo(s: ActiveSession, now?: Date): ActiveSession {
  if (s.phase !== 'playing') return s;
  const isLast = s.index >= s.videoIds.length - 1;
  return { ...closePause(s, now), phase: isLast ? 'done' : 'paused', puzzleUsedThisPause: false };
}

/**
 * The most paused time a session can keep off its clock, in minutes. Drawing along takes longer
 * than the video, so pausing to finish a step is free, but only up to this, so a session can
 * never be stretched out forever.
 */
export const PAUSE_ALLOWANCE_MINUTES = 45;

/** A follow-along video was paused. Its paused time stops counting against the session. */
export function videoPaused(s: ActiveSession, now: Date): ActiveSession {
  if (s.phase !== 'playing' || s.videoPausedAt !== undefined) return s;
  return { ...s, videoPausedAt: now.getTime() };
}

/** A paused follow-along video plays again: the time it was paused is kept off the clock. */
export function videoResumed(s: ActiveSession, now: Date): ActiveSession {
  return s.videoPausedAt === undefined ? s : closePause(s, now);
}

/** Ends an open pause: adds it to the paused time (with `now`), or drops it (without). */
function closePause(s: ActiveSession, now?: Date): ActiveSession {
  if (s.videoPausedAt === undefined) return s;
  const { videoPausedAt, ...rest } = s;
  const added = now ? Math.max(0, now.getTime() - videoPausedAt) : 0;
  return { ...rest, videoPausedMs: (s.videoPausedMs ?? 0) + added };
}

/** Minutes of paused follow-along video kept off this session's clock so far, at most PAUSE_ALLOWANCE_MINUTES. */
export function pausedMinutes(s: ActiveSession, now: Date): number {
  const open = s.videoPausedAt === undefined ? 0 : Math.max(0, now.getTime() - s.videoPausedAt);
  return Math.min(PAUSE_ALLOWANCE_MINUTES, ((s.videoPausedMs ?? 0) + open) / 60000);
}

/** How long the session has run, in minutes, leaving out paused follow-along time (see pausedMinutes). */
export function minutesElapsed(s: ActiveSession, now: Date): number {
  return (now.getTime() - s.startedAt) / 60000 - pausedMinutes(s, now);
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
  if (minutesElapsed(s, now) >= (s.maxMinutes ?? settings.maxSessionMinutes)) return 'time-up';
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

// ---------------------------------------------------------------------------
// Daily bookkeeping: keeping the saved session and the day's count honest.
// The app calls these and then saves whatever they hand back.
// ---------------------------------------------------------------------------

/** How many sessions were used on one local day. */
export interface DailyUsage {
  /** The local day, as YYYY-MM-DD (see localDay). */
  day: string;
  sessions: number;
}

/** A fresh, unused day. */
export function freshUsage(today: string): DailyUsage {
  return { day: today, sessions: 0 };
}

/**
 * Decides, when the app opens, whether a saved session carries on. A session from an earlier
 * day, or one already finished and counted, is dropped: the kid starts at home. (A finished
 * session is counted in the same save that ends it, so it never needs counting here.)
 * Returns the session to carry on with, or undefined when there is none.
 */
export function restoreSession(saved: ActiveSession | undefined, today: string): ActiveSession | undefined {
  if (!saved) return undefined;
  if (saved.day !== today) return undefined;
  if (saved.phase === 'done' && saved.counted) return undefined;
  return saved;
}

/**
 * The daily budget resets at local midnight. Gives back the same usage if it is still today,
 * or a fresh day otherwise, so the caller can tell whether anything changed with `!==`.
 */
export function rollUsage(usage: DailyUsage, today: string): DailyUsage {
  return usage.day === today ? usage : freshUsage(today);
}

/**
 * Every session change goes through here, so a finished session is counted exactly once.
 * When `next` has just finished and was not counted yet, it comes back marked as counted with
 * one more session on the day's usage, and `newlyCounted` is true: save both together.
 * Otherwise both come back unchanged and `newlyCounted` is false.
 */
export function countIfDone(
  next: ActiveSession | undefined,
  usage: DailyUsage,
): { session: ActiveSession | undefined; usage: DailyUsage; newlyCounted: boolean } {
  if (next && next.phase === 'done' && !next.counted) {
    return {
      session: { ...next, counted: true },
      usage: { day: usage.day, sessions: usage.sessions + 1 },
      newlyCounted: true,
    };
  }
  return { session: next, usage, newlyCounted: false };
}

/** A parent gives one session back for today. Never goes below zero. */
export function giveBackSession(usage: DailyUsage): DailyUsage {
  return { ...usage, sessions: Math.max(0, usage.sessions - 1) };
}
