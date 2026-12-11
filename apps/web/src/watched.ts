import type { Room } from '@geode/shared';

/**
 * The kid's Watched shelf looks like a room on the home screen, so it reuses the room screen.
 * It is not a real room: it isn't in the catalog, and sessions started from it belong to the
 * room of their first video.
 */
export const WATCHED_SHELF: Room = {
  id: 'watched',
  name: 'Watched',
  blurb: 'Videos you have seen. Pick a favourite again.',
  challenges: [],
  ageBands: ['10-11', '12-14'],
  onByDefault: true,
  icon: {
    // A clock with an arrow going back round it.
    path: 'M3 12a9 9 0 1 0 2.6-6.4M3 4v4h4M12 7v5l3 2',
    tint: '#ECE4F7',
  },
};
