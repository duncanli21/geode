import type { Catalog, Channel, RoomsFile, VideoEntry, VideosFile } from '@kids-video/shared';
import roomsFile from '../../../catalog/rooms.json';

// The catalog is bundled into the app at build time, so it works offline
// and nothing is fetched from anywhere but the video player.
const channelFiles = import.meta.glob<Channel>('../../../catalog/channels/*.json', { eager: true, import: 'default' });
const videoFiles = import.meta.glob<VideosFile>('../../../catalog/videos/*.json', { eager: true, import: 'default' });

const rooms = roomsFile as unknown as RoomsFile;

export const catalog: Catalog = {
  rooms: rooms.rooms,
  games: rooms.games,
  channels: Object.values(channelFiles),
  videos: Object.values(videoFiles).flatMap((f) => f.videos),
};

const byId = new Map<string, VideoEntry>(catalog.videos.map((v) => [v.id, v]));
export const videoById = (id: string) => byId.get(id);
export const roomById = (id: string) => catalog.rooms.find((r) => r.id === id);
export const allRoomIds = catalog.rooms.map((r) => r.id);
export const defaultGames = catalog.games.filter((g) => g.defaultOn).map((g) => g.id);
