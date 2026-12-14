import { playItems, type Catalog, type PlayItem } from '@geode/shared';
import builtCatalog from 'virtual:geode-catalog';

// The catalog is built with the app and shipped as a file of its own, catalog.js, which the
// service worker keeps with the app code, so it works offline. Being its own file, a new video
// doesn't make tablets download the app code again (see vite.config.ts). The only things
// loaded from outside the app are YouTube's video player and the still frames shown on video
// cards, which come from YouTube's image server (i.ytimg.com; see components/Still.tsx).
//
// It is put together by vite.config.ts from the files in catalog/, using shippedCatalog in
// packages/shared/src/shipped-catalog.ts: only approved videos go in, and fields only reviewers
// need (who decided, when, their notes) are left out. Pending videos never reach the app at all.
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

// Every video by its id, and every part of a long video by its part id ("yt:abc#2"), so a
// session, the watch history and the settings screen can look up either kind the same way.
const byId = new Map<string, PlayItem>(
  catalog.videos.flatMap((v) => [[v.id, v], ...playItems(v).map((i) => [i.id, i] as const)]),
);
/** A video, or one part of a video, by its id. */
export const videoById = (id: string) => byId.get(id);
export const roomById = (id: string) => catalog.rooms.find((r) => r.id === id);
export const allRoomIds = catalog.rooms.map((r) => r.id);
export const defaultGames = catalog.games.filter((g) => g.defaultOn).map((g) => g.id);
