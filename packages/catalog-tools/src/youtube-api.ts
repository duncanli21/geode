/**
 * A small wrapper around the YouTube Data API v3, for tools that run on a computer (never the app).
 * The key goes in the X-Goog-Api-Key header, so it never shows up in a URL or a log line.
 * `fetch` can be swapped out, so tests never touch the network.
 */
export const YOUTUBE_API = 'https://youtube.googleapis.com/youtube/v3';

type Fetch = typeof fetch;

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

export async function youtubeGet<T>(
  endpoint: string,
  params: Record<string, string>,
  key: string,
  fetchImpl: Fetch = fetch,
): Promise<T> {
  const res = await fetchImpl(`${YOUTUBE_API}/${endpoint}?${new URLSearchParams(params)}`, {
    headers: { 'X-Goog-Api-Key': key },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    throw new Error(`YouTube said ${res.status}: ${body.error?.message ?? res.statusText}`);
  }
  return (await res.json()) as T;
}

/** What videos.list returns with part=snippet,contentDetails: the only parts AI review reads. */
export type VideoMetadata = ApiVideo & {
  snippet?: ApiVideo['snippet'] & { description?: string; tags?: string[] };
};

/**
 * Fetches title, description, tags and duration for many videos, 50 at a time (1 quota unit per
 * call). Videos YouTube doesn't return (deleted or private) are simply missing from the map.
 */
export async function fetchVideoMetadata(
  ids: string[],
  key: string,
  fetchImpl: Fetch = fetch,
): Promise<Map<string, VideoMetadata>> {
  const out = new Map<string, VideoMetadata>();
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    const { items } = await youtubeGet<{ items?: VideoMetadata[] }>(
      'videos',
      { part: 'snippet,contentDetails', id: batch.join(','), maxResults: '50' },
      key,
      fetchImpl,
    );
    for (const item of items ?? []) out.set(item.id, item);
  }
  return out;
}
