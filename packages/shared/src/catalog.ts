import type { AgeBand, AgeFit, Catalog, Room, Settings, VideoEntry } from './types';
import { playItems, splitItemId, type PlayItem } from './parts';

const AGE_FITS_FOR_BAND: Record<AgeBand, AgeFit[]> = {
  '10-11': ['10+'],
  '12-14': ['10+', '12+'],
};

/** A kid never sees more than this many rooms, so parents choose which are on. */
export const MAX_ROOMS_ON = 12;

/** A room with fewer videos than this, for this kid, stays hidden so kids never open an empty room. */
export const MIN_ITEMS_TO_SHOW = 8;

type KidFilters = Pick<Settings, 'ageBand' | 'depth' | 'games' | 'rooms'>;

/** Whether a room is meant for this age band. */
export function roomSuits(room: Room, ageBand: AgeBand): boolean {
  return room.ageBands.includes(ageBand);
}

/** How many videos this kid could pick in a room if it were on. */
export function roomItemCount(catalog: Catalog, settings: Omit<KidFilters, 'rooms'>, roomId: string): number {
  return videosForRoom(catalog, { ...settings, rooms: [roomId] }, roomId).length;
}

/** Whether a room has enough videos for this kid to be shown. */
export function roomIsReady(catalog: Catalog, settings: Omit<KidFilters, 'rooms'>, room: Room): boolean {
  return roomItemCount(catalog, settings, room.id) >= (room.minItemsToShow ?? MIN_ITEMS_TO_SHOW);
}

/** Rooms a kid sees: turned on, meant for their age, and with enough videos. In catalog order, at most MAX_ROOMS_ON. */
export function visibleRooms(catalog: Catalog, settings: KidFilters): Room[] {
  return catalog.rooms
    .filter((r) => settings.rooms.includes(r.id) && roomSuits(r, settings.ageBand) && roomIsReady(catalog, settings, r))
    .slice(0, MAX_ROOMS_ON);
}

/** The starting set of rooms for an age band. */
export function defaultRoomsFor(catalog: Pick<Catalog, 'rooms'>, ageBand: AgeBand): string[] {
  return catalog.rooms
    .filter((r) => r.onByDefault && roomSuits(r, ageBand))
    .map((r) => r.id)
    .slice(0, MAX_ROOMS_ON);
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
  if (!room || !roomSuits(room, settings.ageBand)) return [];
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

/**
 * What a kid can pick in a room: each video from videosForRoom, with a video that has parts
 * offered as one item per part instead (see parts.ts).
 */
export function itemsForRoom(
  catalog: Catalog,
  settings: Pick<Settings, 'ageBand' | 'depth' | 'games' | 'rooms'>,
  roomId: string,
): PlayItem[] {
  return videosForRoom(catalog, settings, roomId).flatMap(playItems);
}

/** "yt:abc123" → "abc123". A part's id ("yt:abc123#2") gives its video's YouTube id too. */
export function youtubeId(entryId: string): string {
  const { videoId } = splitItemId(entryId);
  return videoId.startsWith('yt:') ? videoId.slice(3) : videoId;
}
