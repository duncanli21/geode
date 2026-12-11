// Settings saved by an older version of the app: what changes when they are loaded again.
// (Repairing broken or tampered settings is covered in settings-safety.test.ts.)
import { describe, expect, it } from 'vitest';
import { defaultSettings, SETTINGS_VERSION, upgradeSettings } from './defaults';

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
    expect(SETTINGS_VERSION).toBe(5);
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

  it('treats settings from before version 3 as knowing the original six rooms', () => {
    const six = ['engineering', 'space', 'animals', 'how-things-work', 'history', 'game-design'];
    const { knownRooms: _k, settingsVersion: _v, ...old } = defaultSettings(six, []);
    const up = upgradeSettings({ ...old, rooms: ['space'], settingsVersion: 2 }, defaultSettings([...six, 'outdoors'], []));
    expect(up.rooms).toEqual(['space', 'outdoors']);
  });
});

describe('upgrading saved settings with a full set of rooms', () => {
  it('does not turn on a new room when 9 are already on', () => {
    const nine = Array.from({ length: 9 }, (_, i) => `r${i}`);
    const saved = defaultSettings(nine, []);
    const up = upgradeSettings(saved, defaultSettings([...nine, 'new'], [], [...nine, 'new']));
    expect(up.rooms).toEqual(nine);
    expect(up.knownRooms).toContain('new');
  });
});
