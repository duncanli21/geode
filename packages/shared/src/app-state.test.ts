import { describe, expect, it } from 'vitest';
import { appReducer, firstView, initialAppState, storedChanges, type AppAction, type AppState } from './app-state';
import { emptyData, FIRST_TOWER, type StoredData } from './stored';
import { defaultSettings } from './settings';
import { finishVideo, startSession, watchNext, endSession, type ActiveSession } from './session';
import { localDay } from './time';
import { HISTORY_LIMIT } from './history';
import type { Settings } from './types';

const at = (h: number, m = 0, day = 10) => new Date(2026, 11, day, h, m);
const TODAY = '2026-12-10';
const TOMORROW = '2026-12-11';

const settings: Settings = {
  ...defaultSettings(['space', 'animals'], [], ['space', 'animals']),
  pinHash: 'hash',
  pinSalt: 'salt',
  ageBand: '12-14',
  sessionsPerDay: 2,
  maxSessionMinutes: 45,
};

/** A loaded app on the home screen, with `extra` stored. */
function loaded(extra: Partial<StoredData> = {}): AppState {
  return appReducer(initialAppState(TODAY), { type: 'loaded', data: { ...emptyData(TODAY), settings, ...extra } });
}
const run = (state: AppState, ...actions: AppAction[]) => actions.reduce(appReducer, state);
const start = (h = 10, ids = ['yt:a', 'yt:b']): AppAction => ({
  type: 'startRoomSession',
  roomId: 'space',
  videoIds: ids,
  at: at(h),
});

describe('initialAppState and loaded', () => {
  it('starts loading, as a brand-new tablet', () => {
    expect(initialAppState(TODAY)).toEqual({ view: { name: 'loading' }, ...emptyData(TODAY) });
  });

  it('picks the first screen: setup without settings, the session in progress, otherwise home', () => {
    expect(firstView(emptyData(TODAY))).toEqual({ name: 'setup' });
    const session = startSession('space', ['yt:a'], at(10));
    expect(firstView({ ...emptyData(TODAY), settings, session })).toEqual({ name: 'session' });
    expect(firstView({ ...emptyData(TODAY), settings })).toEqual({ name: 'home' });
    expect(loaded().view).toEqual({ name: 'home' });
  });

  it('takes the loaded data as it is', () => {
    const data = {
      ...emptyData(TODAY),
      settings,
      usage: { day: TODAY, sessions: 1 },
      tower: { disks: 4, solvedInARow: 1 },
    };
    const s = appReducer(initialAppState(TODAY), { type: 'loaded', data });
    expect(s.usage).toBe(data.usage);
    expect(s.tower).toBe(data.tower);
    expect(s.settings).toBe(settings);
  });

  it('only loads once, so a second load can’t overwrite changes made since', () => {
    const s = run(loaded(), { type: 'giveBack' }, start());
    expect(appReducer(s, { type: 'loaded', data: emptyData(TODAY) })).toBe(s);
  });
});

describe('navigate', () => {
  it('changes only the screen', () => {
    const s = loaded();
    const next = appReducer(s, { type: 'navigate', view: { name: 'room', roomId: 'space' } });
    expect(next.view).toEqual({ name: 'room', roomId: 'space' });
    expect(storedChanges(s, next)).toEqual({});
  });
});

describe('starting a session', () => {
  it('starts with the parent’s limit and shows it, without counting it yet', () => {
    const s = run(
      loaded({ usage: { day: TODAY, sessions: 1 } }),
      { type: 'navigate', view: { name: 'room', roomId: 'space' } },
      start(),
    );
    expect(s.view).toEqual({ name: 'session' });
    expect(s.session).toEqual(startSession('space', ['yt:a', 'yt:b'], at(10), 45));
    expect(s.usage).toEqual({ day: TODAY, sessions: 1 });
  });

  it('gives the day’s first session a long watch when the parent turned it on', () => {
    const s = run(loaded({ settings: { ...settings, longWatch: 'every-day' } }), start());
    expect(s.session?.maxMinutes).toBe(90);
  });

  it('goes home instead when the day’s sessions are used up', () => {
    const s0 = loaded({ usage: { day: TODAY, sessions: 2 } });
    const s = appReducer(s0, start());
    expect(s.view).toEqual({ name: 'home' });
    expect(s.session).toBeUndefined();
    expect(storedChanges(s0, s)).toEqual({});
  });

  it('goes home instead in quiet hours', () => {
    const s = appReducer(loaded(), start(21));
    expect(s.view).toEqual({ name: 'home' });
    expect(s.session).toBeUndefined();
  });

  it('goes home instead before setup', () => {
    const s = appReducer(appReducer(initialAppState(TODAY), { type: 'loaded', data: emptyData(TODAY) }), start());
    expect(s.view).toEqual({ name: 'home' });
    expect(s.session).toBeUndefined();
  });

  it('does nothing without any videos', () => {
    const s = loaded();
    expect(appReducer(s, start(10, []))).toBe(s);
  });

  it('saves only the session when it starts', () => {
    const s0 = loaded();
    const s = appReducer(s0, start());
    expect(storedChanges(s0, s)).toEqual({ session: s.session });
  });
});

describe('ending a session', () => {
  const playing = () => run(loaded(), start());

  it('counts a session once, when it finishes, and saves it with the day’s count', () => {
    const s0 = playing();
    const paused = appReducer(s0, { type: 'applySession', session: finishVideo(s0.session!, at(10, 20)) });
    expect(paused.usage.sessions).toBe(0);
    expect(storedChanges(s0, paused)).toEqual({ session: paused.session });

    const next = appReducer(paused, {
      type: 'applySession',
      session: watchNext(paused.session!, at(10, 21), settings),
    });
    const done = appReducer(next, { type: 'applySession', session: finishVideo(next.session!, at(10, 40)) });
    expect(done.session).toMatchObject({ phase: 'done', counted: true });
    expect(done.usage).toEqual({ day: TODAY, sessions: 1 });
    expect(storedChanges(next, done)).toEqual({ session: done.session, usage: done.usage });

    // Any later change to the finished session doesn't count it again.
    const again = appReducer(done, { type: 'applySession', session: { ...done.session! } });
    expect(again.usage).toBe(done.usage);
  });

  it('counts a session the kid ends early', () => {
    const s0 = playing();
    const paused = appReducer(s0, { type: 'applySession', session: finishVideo(s0.session!, at(10, 20)) });
    const s = appReducer(paused, { type: 'applySession', session: endSession(paused.session!) });
    expect(s.usage.sessions).toBe(1);
  });

  it('Done clears the counted session and goes home, deleting it from storage', () => {
    const s0 = playing();
    const done = appReducer(s0, { type: 'applySession', session: endSession(s0.session!) });
    const s = appReducer(done, { type: 'finishSession' });
    expect(s.session).toBeUndefined();
    expect(s.view).toEqual({ name: 'home' });
    expect(s.usage.sessions).toBe(1);
    const changes = storedChanges(done, s);
    expect(changes).toEqual({ session: undefined });
    expect('session' in changes).toBe(true);
  });

  it('runs out after the parent’s number of sessions', () => {
    let s = loaded();
    for (let i = 0; i < 2; i++) {
      s = run(s, start(10 + i));
      s = run(s, { type: 'applySession', session: endSession(s.session!) }, { type: 'finishSession' });
    }
    expect(s.usage.sessions).toBe(2);
    s = appReducer(s, start(13));
    expect(s.session).toBeUndefined();
    expect(s.view).toEqual({ name: 'home' });
  });
});

describe('across midnight', () => {
  it('a new day resets the count, and the same day changes nothing', () => {
    const s0 = loaded({ usage: { day: TODAY, sessions: 2 } });
    expect(appReducer(s0, { type: 'newDay', today: TODAY })).toBe(s0);
    const s = appReducer(s0, { type: 'newDay', today: localDay(at(0, 1, 11)) });
    expect(s.usage).toEqual({ day: TOMORROW, sessions: 0 });
    expect(storedChanges(s0, s)).toEqual({ usage: s.usage });
  });

  it('a session that finishes after midnight but before the day resets counts against the day it started', () => {
    const s0 = run(loaded(), start(20, ['yt:a']));
    const done = appReducer(s0, { type: 'applySession', session: finishVideo(s0.session!, at(0, 5, 11)) });
    expect(done.usage).toEqual({ day: TODAY, sessions: 1 });
    const s = appReducer(done, { type: 'newDay', today: TOMORROW });
    expect(s.usage).toEqual({ day: TOMORROW, sessions: 0 });
    // The finished session stays until Done.
    expect(s.session).toBe(done.session);
  });

  it('once the day has reset, a session from yesterday that finishes counts against today', () => {
    const s0 = run(loaded(), start(20, ['yt:a']), { type: 'newDay', today: TOMORROW });
    const s = appReducer(s0, { type: 'applySession', session: finishVideo(s0.session!, at(0, 5, 11)) });
    expect(s.usage).toEqual({ day: TOMORROW, sessions: 1 });
  });
});

describe('settings and the PIN', () => {
  it('saves new settings, PIN included', () => {
    const s0 = loaded();
    const next = { ...settings, pinHash: 'new-hash', pinSalt: 'new-salt', sessionsPerDay: 1 };
    const s = appReducer(s0, { type: 'updateSettings', settings: next });
    expect(s.settings).toBe(next);
    expect(storedChanges(s0, s)).toEqual({ settings: next });
  });

  it('setup turns a brand-new tablet into a set-up one', () => {
    const s0 = appReducer(initialAppState(TODAY), { type: 'loaded', data: emptyData(TODAY) });
    expect(s0.view).toEqual({ name: 'setup' });
    const s = appReducer(s0, { type: 'updateSettings', settings });
    expect(storedChanges(s0, s)).toEqual({ settings });
  });

  it('a lower limit applies to the next start straight away', () => {
    const s = run(
      loaded({ usage: { day: TODAY, sessions: 1 } }),
      { type: 'updateSettings', settings: { ...settings, sessionsPerDay: 1 } },
      start(),
    );
    expect(s.session).toBeUndefined();
  });

  it('giving a session back lowers today’s count, never below zero', () => {
    const s0 = loaded({ usage: { day: TODAY, sessions: 2 } });
    const s = appReducer(s0, { type: 'giveBack' });
    expect(s.usage).toEqual({ day: TODAY, sessions: 1 });
    expect(storedChanges(s0, s)).toEqual({ usage: s.usage });
    expect(run(s, { type: 'giveBack' }, { type: 'giveBack' }).usage.sessions).toBe(0);
  });
});

describe('puzzles', () => {
  const paused = (extra: Partial<StoredData> = {}, more: Partial<Settings> = {}) => {
    const s = run(loaded({ ...extra, settings: { ...settings, ...more } }), start());
    return appReducer(s, { type: 'applySession', session: finishVideo(s.session!, at(10, 20)) });
  };
  const solved = (moves: number, disks = 3, player = ''): AppAction => ({
    type: 'puzzleDone',
    result: { outcome: 'solved', disks, moves, player },
  });

  it('a solve moves the level along, keeps a new best, and uses up this pause’s puzzle', () => {
    const s0 = paused();
    const s = appReducer(s0, solved(7));
    expect(s.tower).toEqual({ disks: 3, solvedInARow: 1 });
    expect(s.bests).toEqual({ '3:': 7 });
    expect(s.session?.puzzleUsedThisPause).toBe(true);
    expect(storedChanges(s0, s)).toEqual({ tower: s.tower, bests: s.bests, session: s.session });
  });

  it('keeps only better bests, per number of disks and player', () => {
    const s = run(paused({ bests: { '3:': 9, '3:Sam': 7 } }), solved(11), solved(8, 3, 'Sam'), solved(8));
    expect(s.bests).toEqual({ '3:': 8, '3:Sam': 7 });
  });

  it('keeps no bests when scores are off, and a skip makes the next puzzle easier', () => {
    const s0 = paused({ tower: { disks: 4, solvedInARow: 1 } }, { scores: 'off' });
    const s = appReducer(s0, solved(15, 4));
    expect(s.bests).toBe(s0.bests);
    expect(s.tower).toEqual({ disks: 5, solvedInARow: 0 });
    const skipped = appReducer(s, {
      type: 'puzzleDone',
      result: { outcome: 'skipped', disks: 5, moves: 3, player: '' },
    });
    expect(skipped.tower).toEqual({ disks: 4, solvedInARow: 0 });
  });

  it('does nothing without a session', () => {
    const s = loaded();
    expect(appReducer(s, solved(7))).toBe(s);
    expect(s.tower).toEqual(FIRST_TOWER);
  });
});

describe('history and saved positions', () => {
  it('records a watch, newest first, and saves only the history', () => {
    const s0 = loaded();
    const s = run(
      s0,
      { type: 'recordWatched', videoId: 'yt:a', at: at(10) },
      { type: 'recordWatched', videoId: 'yt:b', at: at(11) },
    );
    expect(s.history).toEqual([
      { id: 'yt:b', at: at(11).getTime() },
      { id: 'yt:a', at: at(10).getTime() },
    ]);
    expect(storedChanges(s0, s)).toEqual({ history: s.history });
  });

  it('keeps the history within its limit', () => {
    const history = Array.from({ length: HISTORY_LIMIT }, (_, i) => ({ id: `yt:${i}`, at: i }));
    const s = appReducer(loaded({ history }), { type: 'recordWatched', videoId: 'yt:new', at: at(10) });
    expect(s.history).toHaveLength(HISTORY_LIMIT);
    expect(s.history[0]!.id).toBe('yt:new');
  });

  it('remembers where the kid stopped, and forgets it when stopped near the start or end', () => {
    const s0 = loaded();
    const s = appReducer(s0, { type: 'rememberStop', id: 'yt:a', positionS: 300.7, start: 0, end: 900, at: at(10) });
    expect(s.resume).toEqual({ 'yt:a': { s: 300, at: at(10).getTime() } });
    expect(storedChanges(s0, s)).toEqual({ resume: s.resume });
    const near = appReducer(s, { type: 'rememberStop', id: 'yt:a', positionS: 890, start: 0, end: 900, at: at(11) });
    expect(near.resume).toEqual({});
  });

  it('forgets a position, and changes nothing when there was none', () => {
    const s0 = loaded({ resume: { 'yt:a': { s: 100, at: 1 } } });
    expect(appReducer(s0, { type: 'forgetStop', id: 'yt:a' }).resume).toEqual({});
    expect(appReducer(s0, { type: 'forgetStop', id: 'yt:b' })).toBe(s0);
    // Stopping near the start of an item with no saved position changes nothing either.
    expect(appReducer(s0, { type: 'rememberStop', id: 'yt:b', positionS: 5, start: 0, end: 900, at: at(10) })).toBe(s0);
  });

  it('clearing history clears saved positions too, saved together', () => {
    const s0 = loaded({ history: [{ id: 'yt:a', at: 1 }], resume: { 'yt:a': { s: 100, at: 1 } } });
    const s = appReducer(s0, { type: 'clearHistory' });
    expect(storedChanges(s0, s)).toEqual({ history: [], resume: {} });
  });
});

describe('appReducer is pure', () => {
  it('never changes the state it is given, and gives the same answer twice', () => {
    const s0 = run(loaded({ bests: { '3:': 9 } }), start());
    const snapshot = structuredClone(s0);
    const actions: AppAction[] = [
      { type: 'applySession', session: endSession(s0.session as ActiveSession) },
      { type: 'puzzleDone', result: { outcome: 'solved', disks: 3, moves: 7, player: '' } },
      { type: 'giveBack' },
      { type: 'finishSession' },
      { type: 'recordWatched', videoId: 'yt:a', at: at(10) },
      { type: 'rememberStop', id: 'yt:a', positionS: 300, start: 0, end: 900, at: at(10) },
      { type: 'clearHistory' },
      { type: 'newDay', today: TOMORROW },
      start(11),
    ];
    for (const a of actions) expect(appReducer(s0, a)).toEqual(appReducer(s0, a));
    expect(s0).toEqual(snapshot);
  });
});

describe('storedChanges', () => {
  it('lists only the keys that changed, never the screen', () => {
    const a = loaded();
    expect(storedChanges(a, a)).toEqual({});
    const gate: AppState = { ...a, view: { name: 'gate' } };
    expect(storedChanges(a, gate)).toEqual({});
    const tower = { disks: 4, solvedInARow: 0 };
    expect(storedChanges(a, { ...a, tower })).toEqual({ tower });
  });
});
