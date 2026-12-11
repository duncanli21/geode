import type { Settings } from './types';

/** The working name. The owner will pick the real one; change it only here. */
export const APP_NAME = 'Kids Video';
export const APP_NAME_NOTE = 'working name';

export const LIMITS = {
  sessionsPerDay: { min: 1, max: 5 },
  videosPerSession: { min: 2, max: 4 },
  maxSessionMinutes: [30, 45, 60] as const,
  familyPlayers: 6,
};

/** Defaults from the settings reference in the design doc. */
export function defaultSettings(allRoomIds: string[], defaultGames: string[]): Omit<Settings, 'pinHash' | 'pinSalt' | 'ageBand'> {
  return {
    rooms: [...allRoomIds],
    readingMode: 'help-when-tapped',
    practiceHintSeconds: 30,
    largeText: false,
    theme: 'system',
    captions: true,
    depth: 'all',
    sessionsPerDay: 2,
    videosPerSession: 3,
    maxSessionMinutes: 45,
    quietHours: { enabled: true, start: '20:30', end: '07:00' },
    puzzles: { enabled: true, difficulty: 'auto', types: ['tower'] },
    scores: 'personal-bests',
    familyPlayers: [],
    takeawayPrompt: true,
    challenge: true,
    games: [...defaultGames],
    skipSponsors: false,
  };
}
