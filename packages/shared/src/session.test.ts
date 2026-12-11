import { describe, expect, it } from 'vitest';
import {
  availability,
  canAddVideo,
  continueBlock,
  endSession,
  finishVideo,
  sessionsLeft,
  sponsorSkipTarget,
  startSession,
  totalSeconds,
  watchNext,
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
});

describe('sponsor skipping', () => {
  const segs = [{ start_s: 95, end_s: 160 }, { start_s: 600, end_s: 630 }];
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
