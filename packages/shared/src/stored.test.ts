import { describe, expect, it } from 'vitest';
import {
  cleanPinLockout,
  cleanSession,
  emptyData,
  FIRST_TOWER,
  loadBests,
  loadSession,
  loadSettings,
  loadState,
  loadTower,
  loadUsage,
  STORED_KEYS,
} from './stored';
import { defaultSettings, SETTINGS_VERSION } from './settings';
import { startSession, type ActiveSession } from './session';
import type { AgeBand, Settings } from './types';

const ROOMS = ['space', 'animals', 'history'];
const defaultsFor = (_ageBand: AgeBand) => defaultSettings(ROOMS, ['minecraft'], ROOMS);
const now = new Date(2026, 11, 10, 10, 0);
const TODAY = '2026-12-10';

const savedSettings = (extra: Partial<Settings> = {}): Settings => ({
  ...defaultSettings(ROOMS, ['minecraft'], ROOMS),
  pinHash: 'hash',
  pinSalt: 'salt',
  ageBand: '12-14',
  ...extra,
});
const session = (extra: Partial<ActiveSession> = {}): ActiveSession => ({
  ...startSession('space', ['yt:a', 'yt:b'], now, 45),
  ...extra,
});

describe('loadState', () => {
  it('gives a brand-new tablet the empty defaults, with nothing to save', () => {
    expect(loadState({}, now, defaultsFor)).toEqual({ data: emptyData(TODAY), rewrite: [] });
  });

  it('gives back valid stored data from this version unchanged, with nothing to save', () => {
    const raw = {
      settings: savedSettings(),
      usage: { day: TODAY, sessions: 1 },
      session: session(),
      tower: { disks: 4, solvedInARow: 1 },
      bests: { '3:': 7, '4:Sam': 20 },
      history: [
        { id: 'yt:a', at: 2 },
        { id: 'yt:b', at: 1 },
      ],
      resume: { 'yt:a': { s: 100, at: 5 } },
    };
    const { data, rewrite } = loadState(raw, now, defaultsFor);
    expect(rewrite).toEqual([]);
    expect(data).toEqual(raw);
    // The very same values: nothing is copied or reshaped.
    expect(data.usage).toBe(raw.usage);
    expect(data.session).toBe(raw.session);
    expect(data.tower).toBe(raw.tower);
    expect(data.bests).toBe(raw.bests);
  });

  it('never crashes, whatever is stored', () => {
    const junk = [null, 0, -1, NaN, 'x', true, [], [1, 2], {}, { day: 5 }, () => 1];
    for (const v of junk) {
      const raw = Object.fromEntries(STORED_KEYS.map((k) => [k, v]));
      const { data } = loadState(raw, now, defaultsFor);
      expect(data.usage.day).toBe(TODAY);
      expect(data.tower).toEqual(FIRST_TOWER);
      expect(data.settings).toBeUndefined();
      expect(data.session).toBeUndefined();
    }
  });

  it('saves upgraded settings straight away, once', () => {
    const old = loadState({ settings: savedSettings({ settingsVersion: 4 }) }, now, defaultsFor);
    expect(old.rewrite).toEqual(['settings']);
    expect(old.data.settings?.settingsVersion).toBe(SETTINGS_VERSION);
    expect(loadState({ settings: old.data.settings }, now, defaultsFor).rewrite).toEqual([]);
  });

  it('counts the day as used up when today’s usage is broken, using the parent’s limit', () => {
    const { data, rewrite } = loadState(
      { settings: savedSettings({ sessionsPerDay: 3 }), usage: { day: TODAY, sessions: 'lots' } },
      now,
      defaultsFor,
    );
    expect(data.usage).toEqual({ day: TODAY, sessions: 3 });
    expect(rewrite).toEqual(['usage']);
  });

  it('counts a broken session from today, together with usage, but not twice when usage was broken too', () => {
    const settings = savedSettings({ sessionsPerDay: 2 });
    const broken = { day: TODAY, counted: false, videoIds: 'nope' };
    const a = loadState({ settings, usage: { day: TODAY, sessions: 0 }, session: broken }, now, defaultsFor);
    expect(a.data.usage.sessions).toBe(1);
    expect(a.data.session).toBeUndefined();
    expect(a.rewrite).toEqual(['usage', 'session']);
    const b = loadState({ settings, usage: 'broken', session: broken }, now, defaultsFor);
    expect(b.data.usage.sessions).toBe(2);
  });
});

describe('loadSettings', () => {
  it('treats settings without a PIN as no settings, so setup runs again', () => {
    for (const s of [undefined, null, 'x', 7, {}, { pinHash: 5 }, { ...savedSettings(), pinHash: undefined }]) {
      expect(loadSettings(s, defaultsFor)).toEqual({ rewrite: false });
    }
  });

  it('keeps the PIN and repairs broken values', () => {
    const { settings } = loadSettings({ ...savedSettings(), sessionsPerDay: 99, quietHours: 'no' }, defaultsFor);
    expect(settings?.pinHash).toBe('hash');
    expect(settings?.pinSalt).toBe('salt');
    expect(settings?.sessionsPerDay).toBe(5);
    expect(settings?.quietHours).toEqual(defaultsFor('12-14').quietHours);
  });

  it('asks for a save only when the settings came from another version', () => {
    expect(loadSettings(savedSettings(), defaultsFor).rewrite).toBe(false);
    expect(loadSettings(savedSettings({ settingsVersion: 1 }), defaultsFor).rewrite).toBe(true);
    const { settingsVersion: _, ...noVersion } = savedSettings();
    expect(loadSettings(noVersion, defaultsFor).rewrite).toBe(true);
  });
});

describe('loadUsage (fails closed)', () => {
  it('starts a fresh day when nothing is saved, or the saved day is another day', () => {
    expect(loadUsage(undefined, TODAY, 2)).toEqual({ usage: { day: TODAY, sessions: 0 }, repaired: false });
    expect(loadUsage({ day: '2026-12-09', sessions: 2 }, TODAY, 2)).toEqual({
      usage: { day: TODAY, sessions: 0 },
      repaired: false,
    });
    // Another day even with a broken count: the count no longer matters.
    expect(loadUsage({ day: '2026-12-09', sessions: 'x' }, TODAY, 2).usage.sessions).toBe(0);
  });

  it('keeps today’s count, the same object', () => {
    const u = { day: TODAY, sessions: 2 };
    expect(loadUsage(u, TODAY, 2)).toEqual({ usage: u, repaired: false });
    expect(loadUsage(u, TODAY, 2).usage).toBe(u);
  });

  it('never hands back a fresh allowance for a broken count from today: the day is used up', () => {
    for (const sessions of [undefined, null, 'one', -1, 1.5, NaN, Infinity]) {
      expect(loadUsage({ day: TODAY, sessions }, TODAY, 3)).toEqual({
        usage: { day: TODAY, sessions: 3 },
        repaired: true,
      });
    }
  });

  it('counts the day as used up when the record is so broken its day can’t be read', () => {
    for (const saved of [null, 5, 'x', [], {}, { day: 20261210, sessions: 0 }, { day: 'today', sessions: 0 }]) {
      expect(loadUsage(saved, TODAY, 2)).toEqual({ usage: { day: TODAY, sessions: 2 }, repaired: true });
    }
  });

  it('starts fresh without settings, since setup is about to run with the parent there', () => {
    expect(loadUsage('broken', TODAY, undefined)).toEqual({ usage: { day: TODAY, sessions: 0 }, repaired: true });
  });
});

describe('cleanSession', () => {
  it('gives back a valid session as it is, with or without the optional fields', () => {
    const s = session({ videoPausedMs: 1000, videoPausedAt: 5 });
    expect(cleanSession(s)).toBe(s);
    const { maxMinutes: _, ...old } = session();
    expect(cleanSession(old)).toBe(old);
  });

  it('rejects a session missing anything it needs', () => {
    const bad: Partial<Record<keyof ActiveSession, unknown>>[] = [
      { roomId: 3 },
      { videoIds: [] },
      { videoIds: ['a', 2] },
      { videoIds: 'a' },
      { index: -1 },
      { index: 2 },
      { index: 0.5 },
      { phase: 'stopped' },
      { startedAt: NaN },
      { day: 'Monday' },
      { counted: 'yes' },
      { puzzleUsedThisPause: undefined },
    ];
    for (const b of bad) expect(cleanSession({ ...session(), ...b })).toBeUndefined();
    for (const v of [undefined, null, 'x', [], 1]) expect(cleanSession(v)).toBeUndefined();
  });

  it('drops a broken optional field the strict way: the parent’s limit, nothing kept off the clock', () => {
    const fixed = cleanSession({ ...session(), maxMinutes: 'long', videoPausedMs: -5, videoPausedAt: 'x' });
    expect(fixed).toEqual(session({ maxMinutes: undefined }));
    expect(fixed && 'maxMinutes' in fixed).toBe(false);
  });
});

describe('loadSession (counting fails closed)', () => {
  const usage = { day: TODAY, sessions: 1 };

  it('carries on a session from today, with nothing to save', () => {
    const s = session({ phase: 'paused' });
    expect(loadSession(s, usage, false)).toEqual({ session: s, usage, rewrite: [] });
  });

  it('drops (and deletes) a session from an earlier day, or one finished and counted, as before', () => {
    expect(loadSession(session({ day: '2026-12-09' }), usage, false)).toEqual({ usage, rewrite: ['session'] });
    expect(loadSession(session({ phase: 'done', counted: true }), usage, false)).toEqual({
      usage,
      rewrite: ['session'],
    });
  });

  it('counts a finished session that was never counted, together with usage', () => {
    const r = loadSession(session({ phase: 'done', counted: false }), usage, false);
    expect(r.session).toEqual(session({ phase: 'done', counted: true }));
    expect(r.usage).toEqual({ day: TODAY, sessions: 2 });
    expect(r.rewrite).toEqual(['session', 'usage']);
  });

  it('counts a broken session that may be from today and doesn’t say it was counted, rather than losing it', () => {
    for (const saved of [{ ...session(), videoIds: null }, { day: TODAY }, { day: 'garbled' }, 'garbage', null]) {
      expect(loadSession(saved, usage, false)).toEqual({
        usage: { day: TODAY, sessions: 2 },
        rewrite: ['session', 'usage'],
      });
    }
  });

  it('just drops a broken session from another day, or one that says it was counted', () => {
    expect(loadSession({ day: '2026-12-09', counted: false }, usage, false)).toEqual({ usage, rewrite: ['session'] });
    expect(loadSession({ day: TODAY, counted: true }, usage, false)).toEqual({ usage, rewrite: ['session'] });
  });

  it('adds nothing when usage already counts the whole day', () => {
    const full = { day: TODAY, sessions: 2 };
    expect(loadSession({ day: TODAY }, full, true)).toEqual({ usage: full, rewrite: ['session'] });
    expect(loadSession(session({ phase: 'done', counted: false }), full, true).usage).toBe(full);
  });

  it('saves a session whose optional field was repaired', () => {
    expect(loadSession({ ...session(), maxMinutes: 'x' }, usage, false).rewrite).toEqual(['session']);
  });
});

describe('loadTower', () => {
  it('keeps a valid level as it is', () => {
    const t = { disks: 5, solvedInARow: 1 };
    expect(loadTower(t)).toBe(t);
  });

  it('starts again from the first level when broken', () => {
    for (const v of [undefined, null, 'x', {}, { disks: '4' }, { disks: 3.5, solvedInARow: 0 }, { disks: NaN }]) {
      expect(loadTower(v)).toEqual(FIRST_TOWER);
    }
  });

  it('keeps disks in range and repairs the streak', () => {
    expect(loadTower({ disks: 9, solvedInARow: 1 })).toEqual({ disks: 5, solvedInARow: 1 });
    expect(loadTower({ disks: 1, solvedInARow: 0 })).toEqual({ disks: 3, solvedInARow: 0 });
    expect(loadTower({ disks: 4, solvedInARow: -2 })).toEqual({ disks: 4, solvedInARow: 0 });
  });
});

describe('loadBests', () => {
  it('keeps valid bests as they are and drops broken ones', () => {
    const b = { '3:': 7, '4:Sam': 15 };
    expect(loadBests(b)).toBe(b);
    expect(loadBests({ '3:': 7, '4:': 'x', '5:': 0, '5:Sam': 2.5 })).toEqual({ '3:': 7 });
    for (const v of [undefined, null, 'x', [7]]) expect(loadBests(v)).toEqual({});
  });
});

describe('cleanPinLockout (fails open, as before)', () => {
  it('keeps a valid record and treats a broken one as no wait', () => {
    expect(cleanPinLockout({ fails: 5, waitUntil: 123 })).toEqual({ fails: 5, waitUntil: 123 });
    expect(cleanPinLockout(undefined)).toEqual({ fails: 0, waitUntil: 0 });
    expect(cleanPinLockout({ fails: -1, waitUntil: '1' })).toEqual({ fails: 0, waitUntil: 0 });
  });
});
