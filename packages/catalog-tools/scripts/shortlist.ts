/**
 * Finds candidate videos for channels already in the catalog and adds them as *pending* entries
 * for a person to review. For each channel it takes the most-watched videos from 3 minutes up to
 * --max-minutes long (default 40), runs the same checks as the add-a-video tool, and keeps the
 * first few that pass.
 *
 *   YOUTUBE_API_KEY=... pnpm shortlist                          # every real channel, 3 each
 *   YOUTUBE_API_KEY=... pnpm shortlist --per-channel 5 --channel yt:UC...
 *   YOUTUBE_API_KEY=... pnpm shortlist --max-minutes 90         # longer videos, like documentaries
 *   YOUTUBE_API_KEY=... pnpm shortlist --report out.json        # also save titles and descriptions
 *   YOUTUBE_API_KEY=... pnpm shortlist --channel yt:UC... --room history --query history
 *
 * --room puts the videos in another of the channel's rooms (default: its first room), and --query
 * only looks at videos matching those words. Together they pull, say, just the history lessons
 * from a channel that covers every subject.
 *
 * YouTube's search only filters by length group: 'medium' (4 to 20 minutes) and 'long' (over 20).
 * With a limit over 20 minutes both groups are searched, and anything over the limit is dropped.
 * A video over 30 minutes gets parts drafted from its chapters (see draftParts), so a kid can
 * watch it in a shorter session.
 *
 * Costs about 101 API units per channel (a search is 100), or about 201 when both length groups
 * are searched. The free daily quota is 10,000.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { localDay, type Channel, type RoomsFile, type VideoEntry, type VideosFile } from '@geode/shared';
import { checkVideo, draftEntry, fitsMaxMinutes, readMaxMinutes, searchLengths } from '../src/youtube-check';
import type { ApiVideo } from '../src/youtube-api';

const API = 'https://youtube.googleapis.com/youtube/v3';
const here = path.dirname(fileURLToPath(import.meta.url));
const catalog = path.resolve(here, '../../../catalog');

const argv = process.argv.slice(2);
const opt = (name: string) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};
const perChannel = Number(opt('--per-channel') ?? 3);
const onlyChannel = opt('--channel');
const reportFile = opt('--report');
const onlyRoom = opt('--room');
const query = opt('--query');
const readMax = readMaxMinutes(opt('--max-minutes'));
if (readMax === null) {
  console.error('--max-minutes needs a whole number of minutes, 4 or more (like --max-minutes 40).');
  process.exit(1);
}
/** The longest video to keep, in minutes. */
const maxMinutes: number = readMax;
const key = process.env.YOUTUBE_API_KEY;
if (!key) {
  console.error('Set YOUTUBE_API_KEY to your YouTube Data API key first.');
  process.exit(1);
}

async function youtube<T>(endpoint: string, params: Record<string, string>): Promise<T> {
  const res = await fetch(`${API}/${endpoint}?${new URLSearchParams(params)}`, { headers: { 'X-Goog-Api-Key': key! } });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    throw new Error(`YouTube said ${res.status}: ${body.error?.message ?? res.statusText}`);
  }
  return (await res.json()) as T;
}

const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8')) as T;
const writeJson = (file: string, data: unknown) => fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);

type ApiVideoFull = ApiVideo & { snippet?: ApiVideo['snippet'] & { description?: string; tags?: string[] } };

async function main() {
  const rooms = readJson<RoomsFile>(path.join(catalog, 'rooms.json'));
  const gameRooms = new Set(rooms.rooms.filter((r) => r.gamesRoom).map((r) => r.id));
  const channelsDir = path.join(catalog, 'channels');
  const channels = fs
    .readdirSync(channelsDir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => readJson<Channel>(path.join(channelsDir, f)))
    .filter((c) => !c.sample && c.trust_tier !== 'removed' && (!onlyChannel || c.id === onlyChannel));

  const videosDir = path.join(catalog, 'videos');
  const roomFiles = new Map<string, VideosFile>();
  for (const f of fs.readdirSync(videosDir).filter((f) => f.endsWith('.json'))) {
    roomFiles.set(f.replace(/\.json$/, ''), readJson<VideosFile>(path.join(videosDir, f)));
  }
  const known = new Set([...roomFiles.values()].flatMap((r) => r.videos.map((v) => v.id)));
  const today = localDay(new Date());
  const report: { room: string; channel: string; entry: VideoEntry; youtubeTitle: string; description: string }[] = [];
  console.log(`Looking for videos from 3 to ${maxMinutes} minutes long.\n`);

  for (const channel of channels) {
    const channelId = channel.id.replace(/^yt:/, '');
    if (onlyRoom && !channel.rooms.includes(onlyRoom)) {
      console.error(`${channel.name} isn't in the ${onlyRoom} room. Add the room to its channel file first.`);
      process.exit(1);
    }
    const room = onlyRoom ?? channel.rooms[0]!;
    // One search per length group, most watched first. Videos already in the catalog are skipped.
    const ids: string[] = [];
    for (const length of searchLengths(maxMinutes)) {
      const found = await youtube<{ items: { id: { videoId: string } }[] }>('search', {
        part: 'id',
        channelId,
        type: 'video',
        order: 'viewCount',
        videoDuration: length,
        maxResults: '15',
        ...(query ? { q: query } : {}),
      });
      for (const i of found.items)
        if (!known.has(`yt:${i.id.videoId}`) && !ids.includes(i.id.videoId)) ids.push(i.id.videoId);
    }
    if (!ids.length) continue;
    const { items } = await youtube<{ items: ApiVideoFull[] }>('videos', {
      part: 'snippet,contentDetails,status,liveStreamingDetails,statistics',
      id: ids.join(','),
    });
    // The two searches each come most-watched first, so put the two lists together by views.
    const views = (v: ApiVideoFull) => Number(v.statistics?.viewCount ?? 0);
    items.sort((a, b) => views(b) - views(a));
    let kept = 0;
    for (const v of items) {
      if (kept >= perChannel) break;
      const check = checkVideo(v, { id: v.id, shortsLink: false });
      if (check.blockers.length || v.snippet?.channelId !== channelId) continue;
      if (!fitsMaxMinutes(check.durationS, maxMinutes)) continue;
      const entry = draftEntry(v, check, room, today);
      if (channel.age_band === '12-14') entry.age_fit = '12+';
      const text = `${v.snippet?.title ?? ''} ${v.snippet?.description ?? ''} ${(v.snippet?.tags ?? []).join(' ')}`;
      if (gameRooms.has(room) && /minecraft/i.test(text)) entry.game = 'minecraft';
      // A room's first videos start its file.
      if (!rooms.rooms.some((r) => r.id === room)) throw new Error(`No room called ${room} in rooms.json`);
      const file: VideosFile =
        roomFiles.get(room) ?? ({ $schema: '../schema/videos.schema.json', room, videos: [] } as VideosFile);
      roomFiles.set(room, file);
      file.videos.push(entry);
      known.add(entry.id);
      kept++;
      report.push({
        room,
        channel: channel.name,
        entry,
        youtubeTitle: v.snippet?.title ?? '',
        description: (v.snippet?.description ?? '').slice(0, 600),
      });
    }
    console.log(`${channel.name}: ${kept} added`);
  }

  for (const [room, data] of roomFiles) writeJson(path.join(videosDir, `${room}.json`), data);
  if (reportFile) writeJson(reportFile, report);
  console.log(`\n${report.length} pending videos added. A person reviews each one before it can show.`);
}

await main();
