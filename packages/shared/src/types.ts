/**
 * Types shared by the catalog files, the validator and the web app. The catalog types here must
 * match the JSON Schemas in catalog/schema/: change a field or an enum in both places.
 * catalog-schema.test.ts checks that they agree.
 */

export type AgeFit = '10+' | '12+' | 'excluded';
export type Depth = 'intro' | 'curious' | 'deep';
export type Stimulation = 'calm' | 'lively' | 'intense';
export type Decision = 'approved' | 'rejected' | 'pending';
export type TrustTier = 'probation' | 'trusted' | 'removed';
export type AgeBand = '10-11' | '12-14';

/** Things a kid gets ready before a follow-along video. Each has a picture in the app. */
export const SUPPLIES = [
  'pencil',
  'eraser',
  'paper',
  'sharpener',
  'pen',
  'markers',
  'coloured-pencils',
  'crayons',
  'ruler',
  'paint',
  'brush',
  'water-cup',
  'scissors',
  'glue',
] as const;
export type Supply = (typeof SUPPLIES)[number];
/** How hard a follow-along video is to keep up with. */
export type Difficulty = 'easy' | 'medium' | 'challenge';
/** A catalog-wide review a video went through. catalog/schema/videos.schema.json says what each one did. */
export type ReviewId = '2026-12-transcript';

export interface Room {
  id: string;
  name: string;
  /** One short line, about 8 words. */
  blurb: string;
  /** Off-screen, try-at-home challenges; the done screen shows one. */
  challenges: string[];
  /** The age bands this room suits. */
  ageBands: AgeBand[];
  /** Part of the starting set of rooms for the age bands it suits. */
  onByDefault: boolean;
  /** Kids don't see the room until it has this many videos for them (default MIN_ITEMS_TO_SHOW). */
  minItemsToShow?: number;
  icon: {
    /** SVG path data drawn on a 24×24 grid with a stroke, no fill. */
    path: string;
    /** Soft background colour behind the icon. */
    tint: string;
  };
  /** Set on rooms whose videos are about specific games (e.g. Game Design). */
  gamesRoom?: boolean;
  /**
   * Set on rooms whose videos are made to follow along with, like draw-alongs. Every video here
   * lists its `supplies`; the kid gets a Get ready step, big pause, back and slower buttons below
   * the player, and paused time doesn't count against the session (see PAUSE_ALLOWANCE_MINUTES).
   */
  followAlong?: boolean;
}

export interface RoomsFile {
  rooms: Room[];
  /** Games the community has vetted for the Game Design room. */
  games: { id: string; name: string; defaultOn: boolean }[];
}

export interface Channel {
  id: string;
  source: 'youtube';
  name: string;
  rooms: string[];
  age_band: AgeBand;
  trust_tier: TrustTier;
  review_notes: string;
  last_reviewed: string;
  sample?: boolean;
}

export interface SponsorSegment {
  start_s: number;
  end_s: number;
}

/**
 * One part of a long video, played with the official player's start and end times. Parts let a
 * kid watch a video that is longer than their session, one part per pick.
 */
export interface VideoPart {
  title: string;
  start_s: number;
  end_s: number;
}

export interface VideoEntry {
  id: string;
  /** What kind of item this is. Only video exists so far; audio, read-alongs and live events come later. */
  type: 'video';
  source: 'youtube';
  channel: string;
  title: string;
  summary: string;
  duration_s: number;
  rooms: string[];
  age_fit: AgeFit;
  depth: Depth;
  stimulation: Stimulation;
  sponsor_segments: SponsorSegment[];
  made_for_kids: boolean;
  decision: Decision;
  decided_by: string[];
  decided_at: string;
  /** Which game the video is about, for the Game Design room. */
  game?: string;
  /**
   * Splits a long video into parts. Each part is its own card in a room, and the whole video is
   * never offered. Parts are in order, don't overlap, cover the whole video, and each is 3 to 30
   * minutes long (see checkParts).
   */
  parts?: VideoPart[];
  /** What a kid needs to follow along (a follow-along room's videos must list them). */
  supplies?: Supply[];
  /** How hard a follow-along video is to keep up with. */
  difficulty?: Difficulty;
  /**
   * The catalog-wide reviews this video went through (see docs/transcript-review.md). A check,
   * not a decision: who decided is decided_by. Never sent to tablets.
   */
  reviews?: ReviewId[];
  /** Notes for reviewers, like "check the part breaks". Never sent to tablets. */
  review_notes?: string;
  /** Placeholder entry: there is no real video behind it. */
  sample?: boolean;
}

export interface VideosFile {
  room: string;
  videos: VideoEntry[];
}

export interface Catalog {
  rooms: Room[];
  games: RoomsFile['games'];
  channels: Channel[];
  videos: VideoEntry[];
}

export type ReadingMode = 'read-to-me' | 'help-when-tapped' | 'reading-practice';
export type ScoresMode = 'off' | 'personal-bests' | 'family';
export type PuzzleDifficulty = 'auto' | 'easier' | 'harder';
export type PuzzleType = 'tower';
export type DepthSetting = 'intro-curious' | 'all';
/** 'system' follows the device's light or dark setting. */
export type ThemeSetting = 'system' | 'light' | 'dark';
/**
 * When the first session of the day may be a long watch (up to 90 minutes), so a kid can watch a
 * full documentary. Off unless a parent turns it on.
 */
export type LongWatchSetting = 'off' | 'weekends' | 'every-day';
/** Colour themes, all available from the start. Nothing is earned or unlocked. */
export type PaletteId = 'geode' | 'calm' | 'ocean' | 'sunset' | 'galaxy';

export interface Settings {
  pinHash: string;
  pinSalt: string;
  ageBand: AgeBand;
  rooms: string[];
  readingMode: ReadingMode;
  /** 0 means no hint. */
  practiceHintSeconds: 0 | 10 | 30;
  largeText: boolean;
  theme: ThemeSetting;
  palette: PaletteId;
  /** Show the colours button on the kid's home screen. */
  kidPicksColours: boolean;
  captions: boolean;
  depth: DepthSetting;
  sessionsPerDay: number;
  videosPerSession: number;
  maxSessionMinutes: 30 | 45 | 60;
  /** Lets the day's first session run up to 90 minutes, on the days chosen. Every other limit still holds. */
  longWatch: LongWatchSetting;
  quietHours: { enabled: boolean; start: string; end: string };
  puzzles: { enabled: boolean; difficulty: PuzzleDifficulty; types: PuzzleType[] };
  scores: ScoresMode;
  /** Names for the family leaderboard. Stay on this device. */
  familyPlayers: string[];
  takeawayPrompt: boolean;
  challenge: boolean;
  games: string[];
  /** Jump past creators' sponsor segments listed in the catalog. Never touches YouTube's ads. */
  skipSponsors: boolean;
  /**
   * Every room that existed when these settings were last saved. A room added to the catalog
   * later turns on by itself; a room the parent turned off stays off.
   */
  knownRooms: string[];
  /** Bumped when a default changes in a way saved settings should pick up. */
  settingsVersion: number;
}

/** How a puzzle on the pause screen ended, reported by the puzzle back to the app. */
export interface PuzzleResult {
  outcome: 'solved' | 'skipped';
  /** How many disks the tower had. */
  disks: number;
  /** Moves the kid made. */
  moves: number;
  /** Who played, for scores. "" is the kid playing alone. */
  player: string;
}
