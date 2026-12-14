// What the app ships with: the catalog files turned into the catalog that goes to tablets.
//
// apps/web/vite.config.ts reads the files and calls shippedCatalog when the app is built, so it
// is imported there by path, not through '@geode/shared'. Keep this file free of Node and Vite:
// it only takes the parsed files and gives back the catalog.
import type { Catalog, RoomsFile } from './types';

/**
 * Fields that only matter to the people reviewing videos and channels. The app never shows them,
 * so they are left out of what gets sent to tablets.
 */
export const REVIEW_ONLY_FIELDS = ['$schema', 'decided_by', 'decided_at', 'reviews', 'review_notes', 'last_reviewed'];

/** The catalog files as read from disk: rooms.json, every channel file and every room's video file. */
export interface CatalogFiles {
  rooms: RoomsFile;
  channels: Record<string, unknown>[];
  videoFiles: Record<string, unknown>[];
}

const withoutReviewFields = (entry: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(entry).filter(([key]) => !REVIEW_ONLY_FIELDS.includes(key)));

/**
 * The catalog the app is built with. Only approved videos go in, and review-only fields are taken
 * out of every channel and video, so pending videos and reviewers' notes never reach a tablet.
 * Every channel goes in, whatever its trust tier: videosForRoom keeps videos of removed channels
 * off kids' screens.
 */
export function shippedCatalog(files: CatalogFiles): Catalog {
  const channels = files.channels.map(withoutReviewFields);
  const videos = files.videoFiles
    .flatMap((f) => f.videos as Record<string, unknown>[])
    .filter((v) => v.decision === 'approved')
    .map(withoutReviewFields);
  return { rooms: files.rooms.rooms, games: files.rooms.games, channels, videos } as unknown as Catalog;
}
