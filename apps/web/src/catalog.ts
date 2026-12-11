import type { Catalog, VideoEntry } from '@geode/shared';
import builtCatalog from 'virtual:geode-catalog';

// The catalog is bundled into the app at build time, so it works offline. The only things
// loaded from outside the app are YouTube's video player and the still frames shown on video
// cards, which come from YouTube's image server (i.ytimg.com; see components/Still.tsx).
//
// It is put together by vite.config.ts from the files in catalog/: only approved videos go in,
// and fields only reviewers need (who decided, when, their notes) are left out. Pending videos
// never reach the app at all.
//
// Builds made with VITE_SAMPLE_CATALOG=true (the browser tests, and previews that can't reach
// YouTube) use catalog/samples instead: placeholder videos that play without YouTube.
//
// Second safety net: drop anything that is not approved here too, and videosForRoom in
// packages/shared checks again before a video is shown.
export const catalog: Catalog = {
  ...builtCatalog,
  videos: builtCatalog.videos.filter((v) => v.decision === 'approved'),
};

const byId = new Map<string, VideoEntry>(catalog.videos.map((v) => [v.id, v]));
export const videoById = (id: string) => byId.get(id);
export const roomById = (id: string) => catalog.rooms.find((r) => r.id === id);
export const allRoomIds = catalog.rooms.map((r) => r.id);
export const defaultGames = catalog.games.filter((g) => g.defaultOn).map((g) => g.id);
