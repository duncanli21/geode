import { describe, expect, it } from 'vitest';
import { hashPin, isValidPin, makeSalt, verifyPin } from './pin';
import { videosForRoom } from './catalog';
import type { Catalog, VideoEntry } from './types';

describe('PIN', () => {
  it('accepts only 4 digits', () => {
    expect(isValidPin('1234')).toBe(true);
    expect(isValidPin('123')).toBe(false);
    expect(isValidPin('12a4')).toBe(false);
  });
  it('stores a salted hash, not the PIN', async () => {
    const salt = makeSalt();
    const hash = await hashPin('4821', salt);
    expect(hash).not.toContain('4821');
    expect(hash).toHaveLength(64);
    expect(await verifyPin('4821', salt, hash)).toBe(true);
    expect(await verifyPin('4822', salt, hash)).toBe(false);
    expect(await hashPin('4821', makeSalt())).not.toBe(hash);
  });
});

const video = (over: Partial<VideoEntry>): VideoEntry => ({
  id: 'yt:x',
  source: 'youtube',
  channel: 'yt:c',
  title: 't',
  summary: 's',
  duration_s: 600,
  rooms: ['space'],
  age_fit: '10+',
  depth: 'curious',
  stimulation: 'calm',
  sponsor_segments: [],
  made_for_kids: false,
  decision: 'approved',
  decided_by: ['r'],
  decided_at: '2026-12-10',
  ...over,
});

const catalog: Catalog = {
  rooms: [
    { id: 'space', name: 'Space', blurb: '', challenge: '', icon: { path: '', tint: '' } },
    { id: 'games', name: 'Game Design', blurb: '', challenge: '', icon: { path: '', tint: '' }, gamesRoom: true },
  ],
  games: [{ id: 'minecraft', name: 'Minecraft', defaultOn: true }],
  channels: [
    { id: 'yt:c', source: 'youtube', name: 'C', rooms: ['space', 'games'], age_band: '10-11', trust_tier: 'trusted', review_notes: '', last_reviewed: '2026-12-10' },
    { id: 'yt:gone', source: 'youtube', name: 'Gone', rooms: ['space'], age_band: '10-11', trust_tier: 'removed', review_notes: '', last_reviewed: '2026-12-10' },
  ],
  videos: [
    video({ id: 'yt:ok' }),
    video({ id: 'yt:older', age_fit: '12+' }),
    video({ id: 'yt:excluded', age_fit: 'excluded' }),
    video({ id: 'yt:loud', stimulation: 'intense' }),
    video({ id: 'yt:deep', depth: 'deep' }),
    video({ id: 'yt:pending', decision: 'pending' }),
    video({ id: 'yt:removed-channel', channel: 'yt:gone' }),
    video({ id: 'yt:mc', rooms: ['games'], game: 'minecraft' }),
    video({ id: 'yt:other-game', rooms: ['games'], game: 'roblox' }),
  ],
};

const base = { ageBand: '12-14' as const, depth: 'all' as const, games: ['minecraft'], rooms: ['space', 'games'] };
const ids = (s: Parameters<typeof videosForRoom>[1], room: string) => videosForRoom(catalog, s, room).map((v) => v.id);

describe('which videos a kid can see', () => {
  it('shows only approved, age-fit, non-intense videos from active channels', () => {
    expect(ids(base, 'space')).toEqual(['yt:ok', 'yt:older', 'yt:deep']);
  });
  it('hides 12+ videos from the 10 to 11 band', () => {
    expect(ids({ ...base, ageBand: '10-11' }, 'space')).toEqual(['yt:ok', 'yt:deep']);
  });
  it('hides deep videos when the parent picks intro and curious', () => {
    expect(ids({ ...base, depth: 'intro-curious' }, 'space')).toEqual(['yt:ok', 'yt:older']);
  });
  it('shows only games the parent turned on', () => {
    expect(ids(base, 'games')).toEqual(['yt:mc']);
    expect(ids({ ...base, games: [] }, 'games')).toEqual([]);
  });
  it('shows nothing for a room the parent turned off', () => {
    expect(ids({ ...base, rooms: ['games'] }, 'space')).toEqual([]);
  });
});

describe('upgrading saved settings', () => {
  it('turns sponsor skipping on for settings saved before it was the default', async () => {
    const { defaultSettings, upgradeSettings, SETTINGS_VERSION } = await import('./defaults');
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

  it('turns on rooms added since the settings were saved, but not rooms the parent turned off', async () => {
    const { defaultSettings, upgradeSettings } = await import('./defaults');
    const before = defaultSettings(['space', 'history'], []);
    const parentTurnedOffHistory = { ...before, rooms: ['space'] };
    const now = defaultSettings(['space', 'history', 'outdoors'], []);
    const up = upgradeSettings(parentTurnedOffHistory, now);
    expect(up.rooms).toEqual(['space', 'outdoors']);
    expect(up.knownRooms).toEqual(['space', 'history', 'outdoors']);
    // Turning the new room off sticks after the next load.
    expect(upgradeSettings({ ...up, rooms: ['space'] }, now).rooms).toEqual(['space']);
  });

  it('treats settings from before version 3 as knowing the original six rooms', async () => {
    const { defaultSettings, upgradeSettings } = await import('./defaults');
    const six = ['engineering', 'space', 'animals', 'how-things-work', 'history', 'game-design'];
    const { knownRooms: _k, settingsVersion: _v, ...old } = defaultSettings(six, []);
    const up = upgradeSettings({ ...old, rooms: ['space'], settingsVersion: 2 }, defaultSettings([...six, 'outdoors'], []));
    expect(up.rooms).toEqual(['space', 'outdoors']);
  });
});
