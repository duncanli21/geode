// Settings saved by an older version of the app: what changes when they are loaded again.
// (Repairing broken or tampered settings is covered in settings-safety.test.ts.)
import { describe, expect, it } from 'vitest';
import { defaultSettings, SETTINGS_VERSION, upgradeSettings } from './settings';

describe('upgrading saved settings', () => {
  it('turns sponsor skipping on for settings saved before it was the default', () => {
    const d = defaultSettings(['space'], []);
    // Settings saved before versions existed have no settingsVersion.
    const { settingsVersion: _unused, ...rest } = d;
    const old = { ...rest, skipSponsors: false };
    const up = upgradeSettings(old, d);
    expect(up.skipSponsors).toBe(true);
    expect(up.settingsVersion).toBe(SETTINGS_VERSION);
    // A parent who turns it off after the upgrade keeps it off.
    expect(upgradeSettings({ ...up, skipSponsors: false }, d).skipSponsors).toBe(false);
  });

  it('moves a tablet on the old default colours (Calm) to Geode once, and keeps other picks', () => {
    const d = defaultSettings(['space'], []);
    expect(d.palette).toBe('geode');
    expect(upgradeSettings({ ...d, palette: 'calm', settingsVersion: 3 }, d).palette).toBe('geode');
    expect(upgradeSettings({ ...d, palette: 'ocean', settingsVersion: 3 }, d).palette).toBe('ocean');
    // Picking Calm after the upgrade sticks.
    expect(upgradeSettings({ ...d, palette: 'calm' }, d).palette).toBe('calm');
  });

  it('adds the long watch setting, off, to settings saved before it existed', () => {
    const d = defaultSettings(['space'], []);
    expect(d.longWatch).toBe('off');
    const { longWatch: _l, ...old } = d;
    const up = upgradeSettings({ ...old, settingsVersion: 4 }, d);
    expect(up.longWatch).toBe('off');
    expect(up.settingsVersion).toBe(SETTINGS_VERSION);
    expect(SETTINGS_VERSION).toBe(7);
    // A parent's choice sticks after that.
    expect(upgradeSettings({ ...up, longWatch: 'weekends' }, d).longWatch).toBe('weekends');
  });

  it('turns on rooms added since the settings were saved, but not rooms the parent turned off', () => {
    const before = defaultSettings(['space', 'history'], []);
    const parentTurnedOffHistory = { ...before, rooms: ['space'] };
    const now = defaultSettings(['space', 'history', 'outdoors'], []);
    const up = upgradeSettings(parentTurnedOffHistory, now);
    expect(up.rooms).toEqual(['space', 'outdoors']);
    expect(up.knownRooms).toEqual(['space', 'history', 'outdoors']);
    // Turning the new room off sticks after the next load.
    expect(upgradeSettings({ ...up, rooms: ['space'] }, now).rooms).toEqual(['space']);
  });

  it('turns on Vehicles, Mysteries and Dinosaurs once for tablets set up before version 6', () => {
    const all = [
      'space',
      'history',
      'vehicles-and-machines',
      'mysteries-and-puzzles',
      'dinosaurs-and-deep-time',
      'music',
    ];
    // Version 5: the three rooms were known but off by default.
    const saved = { ...defaultSettings(['space', 'history'], [], all), settingsVersion: 5 };
    const now = defaultSettings(
      ['space', 'history', 'vehicles-and-machines', 'mysteries-and-puzzles', 'dinosaurs-and-deep-time'],
      [],
      all,
    );
    const up = upgradeSettings(saved, now);
    expect(up.rooms).toEqual([
      'space',
      'history',
      'vehicles-and-machines',
      'mysteries-and-puzzles',
      'dinosaurs-and-deep-time',
    ]);
    // A parent who turns one off afterwards keeps it off.
    expect(upgradeSettings({ ...up, rooms: ['space', 'history'] }, now).rooms).toEqual(['space', 'history']);
  });

  it("puts Draw Along in Art's place for tablets set up before version 7", () => {
    const all = ['space', 'art-and-drawing', 'history', 'draw-along'];
    // Version 6: Art was in the starting set and Draw Along didn't exist yet.
    const saved = {
      ...defaultSettings(['space', 'art-and-drawing', 'history'], [], ['space', 'art-and-drawing', 'history']),
      settingsVersion: 6,
    };
    const now = defaultSettings(['space', 'history', 'draw-along'], [], all);
    const up = upgradeSettings(saved, now);
    // Same spot, same number of rooms on.
    expect(up.rooms).toEqual(['space', 'draw-along', 'history']);
    // A parent who turns Art back on, or Draw Along off, keeps that.
    expect(upgradeSettings({ ...up, rooms: ['space', 'draw-along', 'history', 'art-and-drawing'] }, now).rooms).toEqual(
      ['space', 'draw-along', 'history', 'art-and-drawing'],
    );
    expect(upgradeSettings({ ...up, rooms: ['space', 'history'] }, now).rooms).toEqual(['space', 'history']);
  });

  it('adds Draw Along before version 7 when Art is off and there is room, but never a thirteenth room', () => {
    const all = ['space', 'art-and-drawing', 'history', 'draw-along'];
    const now = defaultSettings(['space', 'history', 'draw-along'], [], all);
    const artOff = {
      ...defaultSettings(['space', 'history'], [], ['space', 'art-and-drawing', 'history']),
      settingsVersion: 6,
    };
    expect(upgradeSettings(artOff, now).rooms).toEqual(['space', 'history', 'draw-along']);

    const twelve = Array.from({ length: 12 }, (_, i) => `r${i}`);
    const full = { ...defaultSettings(twelve, [], twelve), settingsVersion: 6 };
    const up = upgradeSettings(
      full,
      defaultSettings([...twelve.slice(0, 11), 'draw-along'], [], [...twelve, 'draw-along']),
    );
    expect(up.rooms).toEqual(twelve);
    // A full set with Art on still swaps, since that doesn't add a room.
    const fullWithArt = { ...full, rooms: [...twelve.slice(0, 11), 'art-and-drawing'] };
    expect(upgradeSettings(fullWithArt, now).rooms).toEqual([...twelve.slice(0, 11), 'draw-along']);
  });

  it('treats settings from before version 3 as knowing the original six rooms', () => {
    const six = ['engineering', 'space', 'animals', 'how-things-work', 'history', 'game-design'];
    const { knownRooms: _k, settingsVersion: _v, ...old } = defaultSettings(six, []);
    const up = upgradeSettings(
      { ...old, rooms: ['space'], settingsVersion: 2 },
      defaultSettings([...six, 'outdoors'], []),
    );
    expect(up.rooms).toEqual(['space', 'outdoors']);
  });
});

describe('upgrading saved settings with a full set of rooms', () => {
  it('does not turn on a new room when 12 are already on', () => {
    const full = Array.from({ length: 12 }, (_, i) => `r${i}`);
    const saved = defaultSettings(full, []);
    const up = upgradeSettings(saved, defaultSettings([...full, 'new'], [], [...full, 'new']));
    expect(up.rooms).toEqual(full);
    expect(up.knownRooms).toContain('new');
  });
});
