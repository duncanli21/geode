import { describe, expect, it } from 'vitest';
import { hashPin, isValidPin, makeSalt, verifyPin } from './pin';
import { defaultRoomsFor, MAX_ROOMS_ON, roomItemCount, videosForRoom, visibleRooms } from './catalog';
import type { Catalog, Room, VideoEntry } from './types';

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
  type: 'video',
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

const room = (id: string, over: Partial<Room> = {}): Room => ({
  id,
  name: id,
  blurb: '',
  challenges: ['c'],
  ageBands: ['10-11', '12-14'],
  onByDefault: true,
  icon: { path: '', tint: '' },
  ...over,
});

const catalog: Catalog = {
  rooms: [
    room('space', { minItemsToShow: 1 }),
    room('games', { minItemsToShow: 1, gamesRoom: true }),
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

  it('moves a tablet on the old default colours (Calm) to Geode once, and keeps other picks', async () => {
    const { defaultSettings, upgradeSettings } = await import('./defaults');
    const d = defaultSettings(['space'], []);
    expect(d.palette).toBe('geode');
    expect(upgradeSettings({ ...d, palette: 'calm', settingsVersion: 3 }, d).palette).toBe('geode');
    expect(upgradeSettings({ ...d, palette: 'ocean', settingsVersion: 3 }, d).palette).toBe('ocean');
    // Picking Calm after the upgrade sticks.
    expect(upgradeSettings({ ...d, palette: 'calm' }, d).palette).toBe('calm');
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

describe('which rooms a kid sees', () => {
  const many = (roomId: string, n: number) => Array.from({ length: n }, (_, i) => video({ id: `yt:${roomId}-${i}`, rooms: [roomId] }));
  const c: Catalog = {
    ...catalog,
    rooms: [room('full'), room('thin'), room('older', { ageBands: ['12-14'] }), room('off-by-default', { onByDefault: false })],
    videos: [...many('full', 8), ...many('thin', 7), ...many('older', 8), ...many('off-by-default', 8)],
  };
  const kid = { ageBand: '10-11' as const, depth: 'all' as const, games: [], rooms: ['full', 'thin', 'older', 'off-by-default'] };

  it('hides rooms with fewer than 8 videos, and rooms meant for another age', () => {
    expect(visibleRooms(c, kid).map((r) => r.id)).toEqual(['full', 'off-by-default']);
    expect(visibleRooms(c, { ...kid, ageBand: '12-14' }).map((r) => r.id)).toEqual(['full', 'older', 'off-by-default']);
    expect(roomItemCount(c, kid, 'thin')).toBe(7);
  });

  it('counts only videos this kid could see toward the 8', () => {
    const deepOnly: Catalog = { ...c, videos: many('full', 8).map((v) => ({ ...v, depth: 'deep' as const })) };
    expect(visibleRooms(deepOnly, { ...kid, depth: 'intro-curious' })).toEqual([]);
  });

  it('never shows more than 9 rooms', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `r${i}`);
    const big: Catalog = { ...c, rooms: ids.map((id) => room(id)), videos: ids.flatMap((id) => many(id, 8)) };
    expect(visibleRooms(big, { ...kid, rooms: ids })).toHaveLength(MAX_ROOMS_ON);
  });

  it('starts each age band with its default rooms, at most 9', () => {
    expect(defaultRoomsFor(c, '10-11')).toEqual(['full', 'thin']);
    expect(defaultRoomsFor(c, '12-14')).toEqual(['full', 'thin', 'older']);
  });
});

describe('upgrading saved settings with a full set of rooms', () => {
  it('does not turn on a new room when 9 are already on', async () => {
    const { defaultSettings, upgradeSettings } = await import('./defaults');
    const nine = Array.from({ length: 9 }, (_, i) => `r${i}`);
    const saved = defaultSettings(nine, []);
    const up = upgradeSettings(saved, defaultSettings([...nine, 'new'], [], [...nine, 'new']));
    expect(up.rooms).toEqual(nine);
    expect(up.knownRooms).toContain('new');
  });
});
