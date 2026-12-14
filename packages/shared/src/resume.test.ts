import { describe, expect, it } from 'vitest';
import {
  cleanResume,
  forgetPosition,
  RESUME_LIMIT,
  RESUME_MARGIN_S,
  rememberPosition,
  resumePosition,
  worthResuming,
  type ResumeMap,
} from './resume';

const now = new Date(5000);

describe('which positions are worth remembering', () => {
  it('only more than 30 seconds in and more than 30 seconds before the end', () => {
    expect(RESUME_MARGIN_S).toBe(30);
    expect(worthResuming(30, 0, 600)).toBe(false);
    expect(worthResuming(31, 0, 600)).toBe(true);
    expect(worthResuming(569, 0, 600)).toBe(true);
    expect(worthResuming(570, 0, 600)).toBe(false);
    expect(worthResuming(Number.NaN, 0, 600)).toBe(false);
  });

  it('measures from the start and end of a part, not the whole video', () => {
    // Part 2 runs from 15:00 to 30:00.
    expect(worthResuming(920, 900, 1800)).toBe(false);
    expect(worthResuming(931, 900, 1800)).toBe(true);
    expect(worthResuming(1775, 900, 1800)).toBe(false);
  });
});

describe('remembering a position', () => {
  it('remembers a stop partway and starts there next time', () => {
    const m = rememberPosition({}, 'yt:a', 245.7, 0, 600, now);
    expect(m).toEqual({ 'yt:a': { s: 245, at: 5000 } });
    expect(resumePosition(m, 'yt:a', 0, 600)).toBe(245);
  });

  it('forgets the old position when stopped too near the start or end', () => {
    const m = rememberPosition({}, 'yt:a', 245, 0, 600, now);
    expect(rememberPosition(m, 'yt:a', 10, 0, 600, now)).toEqual({});
    expect(rememberPosition(m, 'yt:a', 590, 0, 600, now)).toEqual({});
  });

  it('keeps each part apart', () => {
    let m: ResumeMap = {};
    m = rememberPosition(m, 'yt:a#1', 300, 0, 900, now);
    m = rememberPosition(m, 'yt:a#2', 1200, 900, 1800, now);
    expect(resumePosition(m, 'yt:a#1', 0, 900)).toBe(300);
    expect(resumePosition(m, 'yt:a#2', 900, 1800)).toBe(1200);
    expect(resumePosition(m, 'yt:a#3', 1800, 2700)).toBeNull();
  });

  it('is cleared when the video ends', () => {
    const m = rememberPosition({}, 'yt:a', 245, 0, 600, now);
    expect(forgetPosition(m, 'yt:a')).toEqual({});
    // Nothing to forget: the same map comes back.
    expect(forgetPosition(m, 'yt:b')).toBe(m);
  });

  it('ignores a saved position that no longer fits, like after the catalog changed a part', () => {
    const m = rememberPosition({}, 'yt:a#2', 1200, 900, 1800, now);
    expect(resumePosition(m, 'yt:a#2', 900, 1210)).toBeNull();
  });

  it('keeps only the newest positions', () => {
    let m: ResumeMap = {};
    for (let i = 0; i < RESUME_LIMIT + 5; i++) m = rememberPosition(m, `v${i}`, 100, 0, 600, new Date(i));
    expect(Object.keys(m)).toHaveLength(RESUME_LIMIT);
    expect(m.v0).toBeUndefined();
    expect(m[`v${RESUME_LIMIT + 4}`]).toBeDefined();
  });
});

describe('cleaning saved positions', () => {
  it('drops anything broken', () => {
    expect(cleanResume(undefined)).toEqual({});
    expect(cleanResume([1, 2])).toEqual({});
    expect(
      cleanResume({
        a: { s: 100, at: 1 },
        b: { s: 'x', at: 1 },
        c: null,
        d: { s: -5, at: 1 },
        e: { s: 50, at: 2, extra: true },
      }),
    ).toEqual({ a: { s: 100, at: 1 }, e: { s: 50, at: 2 } });
  });
});
