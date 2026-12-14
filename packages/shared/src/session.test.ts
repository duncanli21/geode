import { describe, expect, it } from 'vitest';
import {
  availability,
  canAddVideo,
  continueBlock,
  countIfDone,
  endSession,
  finishVideo,
  freshUsage,
  giveBackSession,
  LONG_WATCH_MINUTES,
  longWatchToday,
  markPuzzleUsed,
  minutesElapsed,
  PAUSE_ALLOWANCE_MINUTES,
  pausedMinutes,
  restoreSession,
  rollUsage,
  sessionMinutes,
  sessionsLeft,
  sponsorSkipTarget,
  startSession,
  totalSeconds,
  videoPaused,
  videoResumed,
  videosReached,
  watchNext,
  type ActiveSession,
} from './session';
import { isQuietTime, formatClock, localDay } from './time';

const settings = {
  sessionsPerDay: 2,
  videosPerSession: 3,
  maxSessionMinutes: 45 as const,
  quietHours: { enabled: true, start: '20:30', end: '07:00' },
};
const at = (h: number, m = 0) => new Date(2026, 11, 10, h, m);
const v = (id: string, min: number) => ({ id, duration_s: min * 60 });

describe('quiet hours', () => {
  it('handles ranges across midnight', () => {
    expect(isQuietTime(at(21), settings.quietHours)).toBe(true);
    expect(isQuietTime(at(3), settings.quietHours)).toBe(true);
    expect(isQuietTime(at(7), settings.quietHours)).toBe(false);
    expect(isQuietTime(at(20, 29), settings.quietHours)).toBe(false);
    expect(isQuietTime(at(20, 30), settings.quietHours)).toBe(true);
  });
  it('handles same-day ranges, like school hours', () => {
    const school = { enabled: true, start: '08:00', end: '15:00' };
    expect(isQuietTime(at(9), school)).toBe(true);
    expect(isQuietTime(at(16), school)).toBe(false);
  });
  it('can be turned off', () => {
    expect(isQuietTime(at(22), { ...settings.quietHours, enabled: false })).toBe(false);
  });
  it('formats times for parents', () => {
    expect(formatClock('20:30')).toBe('8:30 pm');
    expect(formatClock('07:00')).toBe('7:00 am');
    expect(formatClock('00:15')).toBe('12:15 am');
    expect(localDay(at(9))).toBe('2026-12-10');
  });
});

describe('daily budget', () => {
  it('counts sessions left and never goes negative', () => {
    expect(sessionsLeft(2, 0)).toBe(2);
    expect(sessionsLeft(2, 5)).toBe(0);
  });
  it('reports quiet time before running out', () => {
    expect(availability(at(10), settings, 0)).toBe('ok');
    expect(availability(at(10), settings, 2)).toBe('out');
    expect(availability(at(22), settings, 0)).toBe('quiet');
  });
});

describe('picking videos', () => {
  it('stops at the videos-per-session limit', () => {
    const picked = [v('a', 5), v('b', 5), v('c', 5)];
    expect(canAddVideo(picked, v('d', 5), settings)).toEqual({ ok: false, reason: 'full' });
    expect(canAddVideo(picked.slice(0, 2), v('d', 5), settings)).toEqual({ ok: true });
  });
  it('keeps the total under the max session length', () => {
    expect(canAddVideo([v('a', 30)], v('b', 20), settings)).toEqual({ ok: false, reason: 'too-long' });
    expect(canAddVideo([v('a', 30)], v('b', 15), settings)).toEqual({ ok: true });
  });
  it('does not add the same video twice', () => {
    expect(canAddVideo([v('a', 3)], v('a', 3), settings)).toEqual({ ok: false, reason: 'already' });
  });
  it('totals the session length', () => {
    expect(totalSeconds([v('a', 3), v('b', 4)])).toBe(420);
  });
});

describe('a session', () => {
  it('pauses between videos and never moves on by itself', () => {
    let s = startSession('space', ['a', 'b', 'c'], at(10));
    expect(s.phase).toBe('playing');
    s = finishVideo(s);
    expect(s.phase).toBe('paused');
    expect(s.index).toBe(0);
    // Finishing again while paused changes nothing.
    expect(finishVideo(s)).toBe(s);
    s = watchNext(s, at(10, 10), settings);
    expect(s).toMatchObject({ phase: 'playing', index: 1 });
  });

  it('ends after the last video', () => {
    let s = startSession('space', ['a', 'b'], at(10));
    s = watchNext(finishVideo(s), at(10, 5), settings);
    s = finishVideo(s);
    expect(s.phase).toBe('done');
  });

  it('can be ended early from the pause screen', () => {
    const s = endSession(finishVideo(startSession('space', ['a', 'b'], at(10))));
    expect(s.phase).toBe('done');
  });

  it('counts puzzle time: once the session is over its max length, there is no next video', () => {
    const s = finishVideo(startSession('space', ['a', 'b', 'c'], at(10)));
    expect(continueBlock(s, at(10, 30), settings)).toBeNull();
    expect(continueBlock(s, at(10, 46), settings)).toBe('time-up');
    expect(watchNext(s, at(10, 46), settings).phase).toBe('done');
  });

  it('respects quiet hours that start mid-session', () => {
    const s = finishVideo(startSession('space', ['a', 'b'], at(20, 20)));
    expect(continueBlock(s, at(20, 31), settings)).toBe('quiet');
  });

  it('refuses an empty session', () => {
    expect(() => startSession('space', [], at(10))).toThrow();
  });

  it('starts on the first video, today, uncounted, with its own copy of the list', () => {
    const ids = ['a', 'b'];
    const s = startSession('space', ids, at(10));
    expect(s).toEqual({
      roomId: 'space',
      videoIds: ['a', 'b'],
      index: 0,
      phase: 'playing',
      startedAt: at(10).getTime(),
      day: '2026-12-10',
      puzzleUsedThisPause: false,
      counted: false,
    });
    ids.push('c');
    expect(s.videoIds).toEqual(['a', 'b']);
  });

  it('a one-video session is done as soon as that video ends', () => {
    expect(finishVideo(startSession('space', ['a'], at(10))).phase).toBe('done');
  });

  it('finishing a video does nothing once the session is done', () => {
    const done = endSession(startSession('space', ['a', 'b'], at(10)));
    expect(finishVideo(done)).toBe(done);
  });

  it('"Watch next" does nothing unless the session is paused', () => {
    const playing = startSession('space', ['a', 'b', 'c'], at(10));
    expect(watchNext(playing, at(10, 5), settings)).toBe(playing);
    const done = endSession(playing);
    expect(watchNext(done, at(10, 5), settings)).toBe(done);
  });

  it('"Watch next" after the last video ends the session instead', () => {
    // Paused on the last video can only happen with odd saved data, but it must still end.
    const s: ActiveSession = { ...startSession('space', ['a', 'b'], at(10)), index: 1, phase: 'paused' };
    expect(continueBlock(s, at(10, 5), settings)).toBe('last-video');
    expect(watchNext(s, at(10, 5), settings).phase).toBe('done');
  });

  it('a fresh pause allows a puzzle again', () => {
    let s = startSession('space', ['a', 'b', 'c'], at(10));
    s = markPuzzleUsed(finishVideo(s));
    expect(s.puzzleUsedThisPause).toBe(true);
    s = finishVideo(watchNext(s, at(10, 5), settings));
    expect(s.phase).toBe('paused');
    expect(s.puzzleUsedThisPause).toBe(false);
  });

  it('counts elapsed minutes from the start, puzzle time included', () => {
    const s = startSession('space', ['a'], at(10));
    expect(minutesElapsed(s, at(10, 30))).toBe(30);
    expect(minutesElapsed(s, at(10))).toBe(0);
  });
});

describe('markPuzzleUsed', () => {
  it('marks the pause as having had its puzzle and changes nothing else', () => {
    const s = finishVideo(startSession('space', ['a', 'b'], at(10)));
    const after = markPuzzleUsed(s);
    expect(after).toEqual({ ...s, puzzleUsedThisPause: true });
    // The original is left alone.
    expect(s.puzzleUsedThisPause).toBe(false);
  });
});

describe('videosReached', () => {
  it('counts the video playing now as reached', () => {
    const s = startSession('space', ['a', 'b', 'c'], at(10));
    expect(videosReached(s)).toBe(1);
    expect(videosReached(finishVideo(s))).toBe(1);
    expect(videosReached(watchNext(finishVideo(s), at(10, 5), settings))).toBe(2);
  });
  it('counts every video after watching them all', () => {
    let s = startSession('space', ['a', 'b'], at(10));
    s = finishVideo(watchNext(finishVideo(s), at(10, 5), settings));
    expect(s.phase).toBe('done');
    expect(videosReached(s)).toBe(2);
  });
  it('counts only the first video when the session ends early', () => {
    const s = endSession(finishVideo(startSession('space', ['a', 'b', 'c'], at(10))));
    expect(videosReached(s)).toBe(1);
  });
  it('never counts more videos than the session has, even with odd saved data', () => {
    const s: ActiveSession = { ...startSession('space', ['a', 'b'], at(10)), index: 5 };
    expect(videosReached(s)).toBe(2);
  });
});

describe('opening the app with a saved session', () => {
  const today = '2026-12-10';
  const playing = startSession('space', ['a', 'b'], at(10));

  it('has nothing to restore when nothing was saved', () => {
    expect(restoreSession(undefined, today)).toBeUndefined();
  });
  it('carries on with a session from today that is still going', () => {
    expect(restoreSession(playing, today)).toBe(playing);
    const paused = finishVideo(playing);
    expect(restoreSession(paused, today)).toBe(paused);
  });
  it('clears a session from an earlier day, whatever state it was in', () => {
    expect(restoreSession(playing, '2026-12-11')).toBeUndefined();
    expect(restoreSession(finishVideo(playing), '2026-12-11')).toBeUndefined();
    const counted = countIfDone(endSession(playing), freshUsage(today)).session;
    expect(restoreSession(counted, '2026-12-11')).toBeUndefined();
  });
  it('clears a session that finished and was counted', () => {
    const counted = countIfDone(endSession(playing), freshUsage(today)).session;
    expect(counted?.counted).toBe(true);
    expect(restoreSession(counted, today)).toBeUndefined();
  });
  it('keeps a finished session that was never counted, so the done screen still shows', () => {
    const done = endSession(playing);
    expect(restoreSession(done, today)).toBe(done);
  });
});

describe('the daily count resets at midnight', () => {
  it('keeps the same usage on the same day, unchanged', () => {
    const u = { day: '2026-12-10', sessions: 2 };
    expect(rollUsage(u, '2026-12-10')).toBe(u);
  });
  it('starts a fresh day at zero on a new day', () => {
    const u = { day: '2026-12-10', sessions: 2 };
    expect(rollUsage(u, '2026-12-11')).toEqual({ day: '2026-12-11', sessions: 0 });
    // Even if the device clock went backwards, the day still changes.
    expect(rollUsage(u, '2026-12-09')).toEqual({ day: '2026-12-09', sessions: 0 });
  });
  it('freshUsage is an unused day', () => {
    expect(freshUsage('2026-12-10')).toEqual({ day: '2026-12-10', sessions: 0 });
  });
});

describe('counting a finished session exactly once', () => {
  const usage = { day: '2026-12-10', sessions: 1 };
  const playing = startSession('space', ['a', 'b'], at(10));

  it('counts a session the moment it finishes', () => {
    const r = countIfDone(endSession(playing), usage);
    expect(r.newlyCounted).toBe(true);
    expect(r.session).toMatchObject({ phase: 'done', counted: true });
    expect(r.usage).toEqual({ day: '2026-12-10', sessions: 2 });
  });
  it('counts a session that finishes after its last video', () => {
    const s = finishVideo(watchNext(finishVideo(playing), at(10, 5), settings));
    expect(countIfDone(s, usage).usage.sessions).toBe(2);
  });
  it('does not count it again when it changes later', () => {
    const first = countIfDone(endSession(playing), usage);
    const again = countIfDone(first.session, first.usage);
    expect(again.newlyCounted).toBe(false);
    expect(again.usage).toBe(first.usage);
    expect(again.session).toBe(first.session);
    expect(again.usage.sessions).toBe(2);
  });
  it('does not count sessions that are still going', () => {
    for (const s of [playing, finishVideo(playing), markPuzzleUsed(finishVideo(playing))]) {
      const r = countIfDone(s, usage);
      expect(r).toEqual({ session: s, usage, newlyCounted: false });
    }
  });
  it('does not count clearing the session away', () => {
    expect(countIfDone(undefined, usage)).toEqual({ session: undefined, usage, newlyCounted: false });
  });
  it('leaves the session and usage it was given alone', () => {
    const done = endSession(playing);
    countIfDone(done, usage);
    expect(done.counted).toBe(false);
    expect(usage.sessions).toBe(1);
  });
  it('counts against the usage day it is given', () => {
    expect(countIfDone(endSession(playing), { day: '2026-12-11', sessions: 0 }).usage).toEqual({
      day: '2026-12-11',
      sessions: 1,
    });
  });
});

describe('a parent giving a session back', () => {
  it('takes one off the day, never below zero', () => {
    expect(giveBackSession({ day: '2026-12-10', sessions: 2 })).toEqual({ day: '2026-12-10', sessions: 1 });
    expect(giveBackSession({ day: '2026-12-10', sessions: 0 })).toEqual({ day: '2026-12-10', sessions: 0 });
  });
  it('then lets the kid start another session', () => {
    expect(availability(at(10), settings, 2)).toBe('out');
    expect(availability(at(10), settings, giveBackSession({ day: '2026-12-10', sessions: 2 }).sessions)).toBe('ok');
  });
});

describe('sponsor skipping', () => {
  const segs = [
    { start_s: 95, end_s: 160 },
    { start_s: 600, end_s: 630 },
  ];
  it('jumps to the end of the segment it is inside', () => {
    expect(sponsorSkipTarget(95, segs)).toBe(160);
    expect(sponsorSkipTarget(120.4, segs)).toBe(160);
    expect(sponsorSkipTarget(610, segs)).toBe(630);
  });
  it('leaves playback alone outside segments and right at the end of one', () => {
    expect(sponsorSkipTarget(94.9, segs)).toBeNull();
    expect(sponsorSkipTarget(159.7, segs)).toBeNull();
    expect(sponsorSkipTarget(300, [])).toBeNull();
  });
});

describe('a long watch', () => {
  // 12 December 2026 is a Saturday, 13 a Sunday, 14 a Monday; 10 is a Thursday.
  const day = (date: number, h = 10) => new Date(2026, 11, date, h);
  const weekends = { longWatch: 'weekends' as const, maxSessionMinutes: 45 as const };
  const everyDay = { longWatch: 'every-day' as const, maxSessionMinutes: 45 as const };
  const off = { longWatch: 'off' as const, maxSessionMinutes: 45 as const };

  it('is off unless a parent turns it on', () => {
    expect(longWatchToday(day(12), off, 0)).toBe(false);
    expect(sessionMinutes(day(12), off, 0)).toBe(45);
  });

  it('on weekends, applies on Saturday and Sunday only', () => {
    expect(longWatchToday(day(12), weekends, 0)).toBe(true);
    expect(longWatchToday(day(13), weekends, 0)).toBe(true);
    expect(longWatchToday(day(14), weekends, 0)).toBe(false);
    expect(longWatchToday(day(10), weekends, 0)).toBe(false);
  });

  it('every day, applies on weekdays too', () => {
    expect(longWatchToday(day(10), everyDay, 0)).toBe(true);
  });

  it('is only ever the first session of the day', () => {
    expect(longWatchToday(day(12), everyDay, 1)).toBe(false);
    expect(sessionMinutes(day(12), everyDay, 1)).toBe(45);
  });

  it('lets the session run up to 90 minutes', () => {
    expect(LONG_WATCH_MINUTES).toBe(90);
    expect(sessionMinutes(day(12), everyDay, 0)).toBe(90);
  });

  it('lets a kid pick up to 90 minutes, but still no more videos than the parent allows', () => {
    const long = { videosPerSession: 3, maxSessionMinutes: sessionMinutes(day(12), everyDay, 0) };
    expect(canAddVideo([], v('doc', 85), long)).toEqual({ ok: true });
    expect(canAddVideo([], v('doc', 85), settings)).toEqual({ ok: false, reason: 'too-long' });
    expect(canAddVideo([v('a', 30), v('b', 30)], v('c', 31), long)).toEqual({ ok: false, reason: 'too-long' });
    expect(canAddVideo([v('a', 5), v('b', 5), v('c', 5)], v('d', 5), long)).toEqual({ ok: false, reason: 'full' });
  });

  it('keeps its own limit for the whole session, whatever happens later in the day', () => {
    const s = startSession('space', ['a', 'b'], at(10), 90);
    expect(s.maxMinutes).toBe(90);
    const paused = finishVideo(s);
    // 60 minutes in: past the parent's 45, but within the long watch.
    expect(continueBlock(paused, at(11), settings)).toBeNull();
    // 90 minutes in, the session is over as usual.
    expect(continueBlock(paused, at(11, 30), settings)).toBe('time-up');
    expect(watchNext(paused, at(11, 30), settings).phase).toBe('done');
  });

  it('still stops for quiet hours', () => {
    const s = finishVideo(startSession('space', ['a', 'b'], at(20), 90));
    expect(continueBlock(s, at(20, 31), settings)).toBe('quiet');
  });

  it("leaves sessions saved before long watches on the parent's limit", () => {
    const s = finishVideo(startSession('space', ['a', 'b'], at(10)));
    expect(s.maxMinutes).toBeUndefined();
    expect(continueBlock(s, at(10, 45), settings)).toBe('time-up');
  });
});

describe('pausing a follow-along video', () => {
  it('keeps paused time off the session clock', () => {
    let s = startSession('draw-along', ['a', 'b'], at(10));
    // 30 minutes in, the kid pauses to finish a step, for 20 minutes.
    s = videoPaused(s, at(10, 30));
    expect(minutesElapsed(s, at(10, 40))).toBe(30);
    s = videoResumed(s, at(10, 50));
    expect(s.videoPausedAt).toBeUndefined();
    expect(pausedMinutes(s, at(10, 50))).toBe(20);
    // At 11:00 the clock says 40 minutes, so "Watch next" is still offered (limit 45).
    s = finishVideo(s, at(11));
    expect(minutesElapsed(s, at(11))).toBe(40);
    expect(continueBlock(s, at(11), settings)).toBeNull();
    // Without the pause it would have been time up.
    expect(continueBlock({ ...s, videoPausedMs: 0 }, at(11), settings)).toBe('time-up');
  });

  it('counts a pause that is still going when the kid stops the video', () => {
    let s = startSession('draw-along', ['a', 'b'], at(10));
    s = videoPaused(s, at(10, 10));
    s = finishVideo(s, at(10, 25));
    expect(s.videoPausedAt).toBeUndefined();
    expect(pausedMinutes(s, at(10, 30))).toBe(15);
  });

  it('keeps at most 45 minutes off the clock in a whole session, however often it pauses', () => {
    expect(PAUSE_ALLOWANCE_MINUTES).toBe(45);
    let s = startSession('draw-along', ['a', 'b', 'c'], at(10));
    s = videoResumed(videoPaused(s, at(10, 5)), at(10, 35));
    s = watchNext(finishVideo(s, at(10, 40)), at(10, 40), settings);
    s = videoResumed(videoPaused(s, at(10, 45)), at(11, 15));
    expect(pausedMinutes(s, at(11, 20))).toBe(45);
    // 80 minutes since the start, 45 of them free: 35 count.
    expect(minutesElapsed(s, at(11, 20))).toBe(35);
    // An open pause can't go past the allowance either.
    s = videoPaused(s, at(11, 20));
    expect(minutesElapsed(s, at(13))).toBe(180 - 45);
    expect(continueBlock(finishVideo(s, at(13)), at(13), settings)).toBe('time-up');
  });

  it("only counts pauses while a video is playing, and a second pause doesn't restart the first", () => {
    const between = finishVideo(startSession('draw-along', ['a', 'b'], at(10)));
    expect(videoPaused(between, at(10, 5))).toBe(between);
    const s = videoPaused(startSession('draw-along', ['a', 'b'], at(10)), at(10, 5));
    expect(videoPaused(s, at(10, 9))).toBe(s);
    expect(videoResumed(startSession('draw-along', ['a'], at(10)), at(10, 5)).videoPausedMs).toBeUndefined();
  });

  it("leaves other sessions' clocks alone", () => {
    const s = startSession('space', ['a', 'b'], at(10));
    expect(pausedMinutes(s, at(10, 30))).toBe(0);
    expect(minutesElapsed(s, at(10, 30))).toBe(30);
  });
});
