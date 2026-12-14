/**
 * Pure helpers for the add-a-video tool: read a YouTube link, check what the YouTube Data API
 * says about the video, and draft a catalog entry for a person to finish and approve.
 * No network code here, so it is easy to test.
 */
import type { Channel, VideoEntry } from '@geode/shared';
import { draftParts } from './part-drafts';

const ID = /^[A-Za-z0-9_-]{11}$/;

export interface ParsedLink {
  id: string;
  /** The link was a youtube.com/shorts/ link. */
  shortsLink: boolean;
}

/** Gets the 11-character video id from any common YouTube link, or a bare id. Null if none. */
export function parseYouTubeLink(input: string): ParsedLink | null {
  const text = input.trim();
  if (ID.test(text)) return { id: text, shortsLink: false };
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  const parts = url.pathname.split('/').filter(Boolean);
  let id: string | undefined;
  let shortsLink = false;
  if (host === 'youtu.be') id = parts[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (parts[0] === 'watch') id = url.searchParams.get('v') ?? undefined;
    else if (parts[0] && ['shorts', 'embed', 'live', 'v'].includes(parts[0])) {
      id = parts[1];
      shortsLink = parts[0] === 'shorts';
    }
  }
  return id && ID.test(id) ? { id, shortsLink } : null;
}

/** Turns YouTube's ISO 8601 duration (like PT1H2M3S or P1DT2H) into seconds. Null if unreadable. */
export function parseIsoDuration(iso: string): number | null {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(iso);
  if (!m || iso === 'P' || iso.endsWith('T')) return null;
  const [d, h, min, s] = m.slice(1).map((x) => Number(x ?? 0)) as [number, number, number, number];
  return ((d * 24 + h) * 60 + min) * 60 + s;
}

/** The parts of a videos.list item the tool asks for. */
export interface ApiVideo {
  id: string;
  snippet?: {
    title?: string;
    channelId?: string;
    channelTitle?: string;
    liveBroadcastContent?: string;
    /** Read for the creator's chapter list, when the video needs parts. */
    description?: string;
  };
  contentDetails?: {
    duration?: string;
    contentRating?: { ytRating?: string };
    regionRestriction?: { allowed?: string[]; blocked?: string[] };
  };
  status?: { privacyStatus?: string; embeddable?: boolean; madeForKids?: boolean };
  liveStreamingDetails?: object;
  /** Asked for by the shortlist tool, to put the most-watched videos first. */
  statistics?: { viewCount?: string };
}

export interface VideoCheck {
  /** Reasons the video can't go in the catalog at all. */
  blockers: string[];
  /** Things a person should know before approving it. */
  warnings: string[];
  durationS: number | null;
}

/** The shortest video the catalog allows (also the YouTube Shorts limit). */
export const MIN_DURATION_S = 180;

export function checkVideo(v: ApiVideo, link: ParsedLink): VideoCheck {
  const blockers: string[] = [];
  const warnings: string[] = [];
  const durationS = v.contentDetails?.duration ? parseIsoDuration(v.contentDetails.duration) : null;

  if (link.shortsLink) blockers.push('This is a YouTube Short. Geode only uses regular videos.');
  if (durationS === null) blockers.push('YouTube did not say how long the video is.');
  else if (durationS < MIN_DURATION_S) {
    blockers.push(`It is only ${durationS} seconds long. Videos must be at least 3 minutes (shorter ones are usually Shorts).`);
  }
  const live = v.snippet?.liveBroadcastContent;
  if (live === 'live' || live === 'upcoming') blockers.push('It is a livestream that is live or has not happened yet.');
  else if (v.liveStreamingDetails) warnings.push('It was recorded from a livestream. Check it is not mostly chat or waiting.');
  if (v.status?.privacyStatus !== 'public') blockers.push(`It is ${v.status?.privacyStatus ?? 'not public'}, not public.`);
  if (v.status?.embeddable !== true) blockers.push('The creator does not allow it to be played inside other apps.');
  if (v.contentDetails?.contentRating?.ytRating === 'ytAgeRestricted') blockers.push('YouTube marks it as age-restricted.');
  if (v.status?.madeForKids === undefined) warnings.push('YouTube did not report its Made for Kids setting; it is saved as false.');
  const region = v.contentDetails?.regionRestriction;
  if (region?.allowed || region?.blocked?.length) warnings.push('It cannot be watched in some countries.');
  const title = v.snippet?.title ?? '';
  if (title.length > TITLE_MAX) warnings.push(`The YouTube title is over ${TITLE_MAX} characters, so it was cut. Write a calm one.`);
  return { blockers, warnings, durationS };
}

const TITLE_MAX = 60;

/**
 * The longest video the shortlist tool looks for unless told otherwise (--max-minutes).
 * Anything up to 40 minutes fits in the default 45-minute session.
 */
export const DEFAULT_MAX_MINUTES = 40;

/** YouTube's search splits videos into length groups: 'medium' is 4 to 20 minutes, 'long' is over 20. */
export type SearchLength = 'medium' | 'long';

/** Reads the --max-minutes flag. Gives the default when it is missing, and null when it isn't a sensible number. */
export function readMaxMinutes(text: string | undefined): number | null {
  if (text === undefined) return DEFAULT_MAX_MINUTES;
  const n = Number(text);
  // Below 4 minutes YouTube's length groups have nothing to offer, since Geode's minimum is 3.
  if (!Number.isInteger(n) || n < 4) return null;
  return n;
}

/** Which of YouTube's length groups to search for videos up to `maxMinutes` long. */
export function searchLengths(maxMinutes: number): SearchLength[] {
  return maxMinutes > 20 ? ['medium', 'long'] : ['medium'];
}

/** Whether a video is no longer than `maxMinutes`. (The 3-minute minimum is checked by checkVideo.) */
export function fitsMaxMinutes(durationS: number | null, maxMinutes: number): boolean {
  return durationS !== null && durationS <= maxMinutes * 60;
}

/** Placeholder text a person must replace. The tool reports entries that still contain it. */
export const NEEDS_SUMMARY = 'TODO: one plain sentence about the video, written by a person.';

/** Cuts a title to the catalog's limit at a word boundary. */
export function shortTitle(title: string): string {
  const t = title.replace(/\s+/g, ' ').trim();
  if (t.length <= TITLE_MAX) return t || 'Untitled video';
  const cut = t.slice(0, TITLE_MAX + 1);
  const space = cut.lastIndexOf(' ');
  return (space > 20 ? cut.slice(0, space) : t.slice(0, TITLE_MAX)).replace(/[\s\-–—|:,(]+$/, '');
}

/**
 * A pending entry for the room file. Pending entries never show in the app; a person edits the
 * title, summary, age fit, depth and stimulation, then changes the decision to approved.
 * A video over 30 minutes gets parts drafted from its chapters (see draftParts), with a review note.
 */
export function draftEntry(v: ApiVideo, check: VideoCheck, room: string, today: string): VideoEntry {
  const entry: VideoEntry = {
    id: `yt:${v.id}`,
    type: 'video',
    source: 'youtube',
    channel: `yt:${v.snippet?.channelId ?? ''}`,
    title: shortTitle(v.snippet?.title ?? ''),
    summary: NEEDS_SUMMARY,
    duration_s: check.durationS ?? 0,
    rooms: [room],
    age_fit: '10+',
    depth: 'curious',
    stimulation: 'calm',
    sponsor_segments: [],
    made_for_kids: v.status?.madeForKids ?? false,
    decision: 'pending',
    decided_by: ['add-video-tool'],
    decided_at: today,
  };
  const drafted = draftParts(entry.duration_s, v.snippet?.description ?? '');
  if (drafted) {
    entry.parts = drafted.parts;
    entry.review_notes = drafted.note;
  }
  return entry;
}

/** A new channel file, on probation until a person reviews the channel. */
export function draftChannel(channelId: string, name: string, room: string, today: string): Channel {
  return {
    id: `yt:${channelId}`,
    source: 'youtube',
    name: name.trim() || channelId,
    rooms: [room],
    age_band: '10-11',
    trust_tier: 'probation',
    review_notes: 'TODO: added by the add-a-video tool. A person still needs to review this channel.',
    last_reviewed: today,
  };
}

/** A safe file name for a channel, like "veritasium". */
export function channelFileName(name: string, channelId: string): string {
  const slug = name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${slug || channelId.toLowerCase()}.json`;
}
