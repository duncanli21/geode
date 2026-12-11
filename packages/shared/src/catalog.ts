import type { AgeBand, AgeFit, Catalog, Room, Settings, VideoEntry } from './types';

const AGE_FITS_FOR_BAND: Record<AgeBand, AgeFit[]> = {
  '10-11': ['10+'],
  '12-14': ['10+', '12+'],
};

/** Rooms the parent turned on, in catalog order. */
export function visibleRooms(catalog: Catalog, settings: Pick<Settings, 'rooms'>): Room[] {
  return catalog.rooms.filter((r) => settings.rooms.includes(r.id));
}

/**
 * Videos a kid may pick in a room. Every rule that keeps a video off a kid's screen lives here,
 * so it can be tested in one place.
 */
export function videosForRoom(
  catalog: Catalog,
  settings: Pick<Settings, 'ageBand' | 'depth' | 'games' | 'rooms'>,
  roomId: string,
): VideoEntry[] {
  if (!settings.rooms.includes(roomId)) return [];
  const room = catalog.rooms.find((r) => r.id === roomId);
  if (!room) return [];
  const removedChannels = new Set(catalog.channels.filter((c) => c.trust_tier === 'removed').map((c) => c.id));
  const knownChannels = new Set(catalog.channels.map((c) => c.id));
  const ages = AGE_FITS_FOR_BAND[settings.ageBand];
  return catalog.videos.filter((v) => {
    if (!v.rooms.includes(roomId)) return false;
    if (v.decision !== 'approved') return false;
    if (!ages.includes(v.age_fit)) return false;
    if (v.stimulation === 'intense') return false;
    if (settings.depth === 'intro-curious' && v.depth === 'deep') return false;
    if (!knownChannels.has(v.channel) || removedChannels.has(v.channel)) return false;
    if (v.game && !settings.games.includes(v.game)) return false;
    return true;
  });
}

/** "yt:abc123" → "abc123". */
export function youtubeId(entryId: string): string {
  return entryId.startsWith('yt:') ? entryId.slice(3) : entryId;
}
