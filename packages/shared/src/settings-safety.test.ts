import { describe, expect, it } from 'vitest';
import { defaultSettings, sanitizeSettings, upgradeSettings, SETTINGS_VERSION } from './settings';
import { formatClock, isQuietTime, isValidClock, readClock } from './time';
import { availability } from './session';
import type { Settings } from './types';

const d = defaultSettings(['space'], ['minecraft'], ['space', 'history']);
const at = (h: number, m = 0) => new Date(2026, 11, 10, h, m);

describe('repairing saved settings', () => {
  it('leaves good settings exactly as they were', () => {
    const good = {
      ...d,
      pinHash: 'h',
      pinSalt: 's',
      ageBand: '12-14' as const,
      palette: 'ocean' as const,
      sessionsPerDay: 4,
    };
    expect(sanitizeSettings(good, d)).toEqual(good);
  });

  it('turns an unknown long watch choice off', () => {
    expect(sanitizeSettings({ longWatch: 'always' }, d).longWatch).toBe('off');
    expect(sanitizeSettings({ longWatch: 'every-day' }, d).longWatch).toBe('every-day');
  });

  it('keeps numbers inside the limits', () => {
    expect(sanitizeSettings({ sessionsPerDay: 99, videosPerSession: 0 }, d)).toMatchObject({
      sessionsPerDay: 5,
      videosPerSession: 2,
    });
    expect(sanitizeSettings({ sessionsPerDay: -3, videosPerSession: 3.6 }, d)).toMatchObject({
      sessionsPerDay: 1,
      videosPerSession: 4,
    });
    expect(sanitizeSettings({ sessionsPerDay: 'lots', videosPerSession: NaN }, d)).toMatchObject({
      sessionsPerDay: 2,
      videosPerSession: 3,
    });
    expect(sanitizeSettings({ maxSessionMinutes: 500 }, d).maxSessionMinutes).toBe(45);
  });

  it('puts unknown choices back to their defaults', () => {
    const fixed = sanitizeSettings(
      {
        palette: 'neon',
        theme: 'blue',
        readingMode: 42,
        depth: null,
        scores: 'all',
        practiceHintSeconds: 5,
        largeText: 'yes',
        ageBand: '3-5',
      },
      d,
    );
    expect(fixed).toMatchObject({
      palette: 'geode',
      theme: 'system',
      readingMode: 'help-when-tapped',
      depth: 'all',
      scores: 'personal-bests',
      practiceHintSeconds: 30,
      largeText: false,
      ageBand: '10-11',
    });
  });

  it('repairs broken quiet hours and lists', () => {
    const fixed = sanitizeSettings(
      {
        quietHours: { enabled: 'no', start: '25:00', end: 'later' },
        rooms: 'space',
        games: [1, 'minecraft'],
        familyPlayers: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
        puzzles: 'on',
      },
      d,
    );
    expect(fixed.quietHours).toEqual(d.quietHours);
    expect(fixed.rooms).toEqual(d.rooms);
    expect(fixed.games).toEqual(['minecraft']);
    expect(fixed.familyPlayers).toHaveLength(6);
    expect(fixed.puzzles).toEqual(d.puzzles);
  });

  it('copes with settings that are not an object at all', () => {
    expect(sanitizeSettings(null, d)).toMatchObject({ ...d, settingsVersion: 1 });
    expect(sanitizeSettings('oops', d).rooms).toEqual(d.rooms);
  });

  it('upgrading broken settings gives usable settings instead of crashing', () => {
    const broken = {
      ...d,
      knownRooms: 7,
      rooms: null,
      quietHours: { enabled: true, start: '8pm', end: '07:00' },
      settingsVersion: 'x',
    };
    const up = upgradeSettings(broken as unknown as Partial<Settings>, d);
    expect(up.settingsVersion).toBe(SETTINGS_VERSION);
    expect(up.quietHours.start).toBe('20:30');
    expect(up.rooms).toContain('space');
    expect(() => availability(at(12), up, 0)).not.toThrow();
  });
});

describe('reading clock times', () => {
  it('reads good times and rejects bad ones without throwing', () => {
    expect(readClock('20:30')).toBe(20 * 60 + 30);
    expect(readClock('7:05')).toBe(7 * 60 + 5);
    for (const bad of ['24:00', '12:60', '8pm', '', '12:5', ' 12:00', undefined, null, 1230]) {
      expect(readClock(bad)).toBeNull();
      expect(isValidClock(bad)).toBe(false);
    }
  });

  it('shows a broken time as it is instead of crashing', () => {
    expect(formatClock('99:99')).toBe('99:99');
  });

  it('treats a broken quiet-hours time as quiet (the safer side)', () => {
    expect(isQuietTime(at(12), { enabled: true, start: 'bad', end: '07:00' })).toBe(true);
    expect(isQuietTime(at(12), { enabled: true, start: '20:30', end: '30:00' })).toBe(true);
    // Turned off still means off.
    expect(isQuietTime(at(12), { enabled: false, start: 'bad', end: 'bad' })).toBe(false);
  });

  it('treats start equal to end as no quiet window', () => {
    for (const h of [0, 8, 12, 20, 23]) {
      expect(isQuietTime(at(h), { enabled: true, start: '08:00', end: '08:00' })).toBe(false);
    }
  });
});
