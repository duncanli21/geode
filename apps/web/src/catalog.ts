import type { Catalog, Channel, RoomsFile, VideoEntry, VideosFile } from '@geode/shared';
import roomsFile from '../../../catalog/rooms.json';

// The catalog is bundled into the app at build time, so it works offline. The only things
// loaded from outside the app are YouTube's video player and the still frames shown on video
// cards, which come from YouTube's image server (i.ytimg.com; see components/Still.tsx).
//
// Builds made with VITE_SAMPLE_CATALOG=true (the browser tests, and previews that can't reach
// YouTube) use catalog/samples instead: placeholder videos that play without YouTube.
const useSamples = import.meta.env.VITE_SAMPLE_CATALOG === 'true';
const channelFiles = useSamples
  ? import.meta.glob<Channel>('../../../catalog/samples/channels/*.json', { eager: true, import: 'default' })
  : import.meta.glob<Channel>('../../../catalog/channels/*.json', { eager: true, import: 'default' });
const videoFiles = useSamples
  ? import.meta.glob<VideosFile>('../../../catalog/samples/videos/*.json', { eager: true, import: 'default' })
  : import.meta.glob<VideosFile>('../../../catalog/videos/*.json', { eager: true, import: 'default' });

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
