import { describe, expect, it } from 'vitest';
import { DEFAULT_PALETTE, defaultSettings, LIMITS, sanitizeSettings, SETTINGS_VERSION } from './defaults';
import { isValidClock } from './time';

describe('defaultSettings', () => {
  it('starts with the given rooms and games, and knows every room', () => {
    const d = defaultSettings(['space'], ['minecraft'], ['space', 'history']);
    expect(d.rooms).toEqual(['space']);
    expect(d.games).toEqual(['minecraft']);
    expect(d.knownRooms).toEqual(['space', 'history']);
  });
  it('treats the starting rooms as every room when no full list is given', () => {
    expect(defaultSettings(['space', 'animals'], []).knownRooms).toEqual(['space', 'animals']);
  });
  it('copies the lists it is given, so changing one later changes nothing else', () => {
    const rooms = ['space'];
    const games = ['minecraft'];
    const d = defaultSettings(rooms, games);
    rooms.push('history');
    games.push('chess');
    expect(d.rooms).toEqual(['space']);
    expect(d.knownRooms).toEqual(['space']);
    expect(d.games).toEqual(['minecraft']);
  });
  it('uses the design doc defaults: gentle limits, quiet hours on, the brand colours', () => {
    const d = defaultSettings(['space'], []);
    expect(d).toMatchObject({
      sessionsPerDay: 2,
      videosPerSession: 3,
      maxSessionMinutes: 45,
      quietHours: { enabled: true, start: '20:30', end: '07:00' },
      palette: DEFAULT_PALETTE,
      theme: 'system',
      readingMode: 'help-when-tapped',
      captions: true,
      skipSponsors: true,
      familyPlayers: [],
      settingsVersion: SETTINGS_VERSION,
    });
  });
  it('stays inside the limits parents can choose from', () => {
    const d = defaultSettings(['space'], []);
    expect(d.sessionsPerDay).toBeGreaterThanOrEqual(LIMITS.sessionsPerDay.min);
    expect(d.sessionsPerDay).toBeLessThanOrEqual(LIMITS.sessionsPerDay.max);
    expect(d.videosPerSession).toBeGreaterThanOrEqual(LIMITS.videosPerSession.min);
    expect(d.videosPerSession).toBeLessThanOrEqual(LIMITS.videosPerSession.max);
    expect(LIMITS.maxSessionMinutes).toContain(d.maxSessionMinutes);
    expect(isValidClock(d.quietHours.start) && isValidClock(d.quietHours.end)).toBe(true);
  });
  it('is already clean: repairing the defaults changes nothing', () => {
    const d = defaultSettings(['space'], ['minecraft'], ['space', 'history']);
    expect(sanitizeSettings(d, d)).toEqual(d);
  });
  it('has no PIN or age band: setup adds those', () => {
    const d = defaultSettings(['space'], []);
    expect('pinHash' in d).toBe(false);
    expect('pinSalt' in d).toBe(false);
    expect('ageBand' in d).toBe(false);
  });
});
