/**
 * The add-a-video tool. Paste a YouTube link and a room; it asks YouTube's Data API about the
 * video, refuses Shorts, livestreams, private and unembeddable videos, and adds a *pending*
 * entry to the room's file (plus a channel file on probation if the channel is new).
 * Pending entries never show in the app. A person finishes the entry and approves it.
 * A video over 30 minutes gets parts drafted from the creator's chapters, for the person to check.
 *
 *   YOUTUBE_API_KEY=... pnpm add-video <link> --room space
 *   YOUTUBE_API_KEY=... pnpm add-video <link> --room space --dry-run   # only check, write nothing
 *
 * The key is read from the environment and only ever sent to Google. Never commit it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatPosition, localDay, type Channel, type RoomsFile, type VideosFile } from '@geode/shared';
import { channelFileName, checkVideo, draftChannel, draftEntry, parseYouTubeLink } from '../src/youtube-check';
import type { ApiVideo } from '../src/youtube-api';

const API = 'https://youtube.googleapis.com/youtube/v3';
const here = path.dirname(fileURLToPath(import.meta.url));
const catalog = path.resolve(here, '../../../catalog');

function fail(message: string): never {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
}

function args() {
  const rest = process.argv.slice(2);
  const flag = (name: string) => {
    const i = rest.indexOf(name);
    if (i < 0) return undefined;
    const value = rest[i + 1];
    rest.splice(i, 2);
    return value;
  };
  const dryRun = rest.includes('--dry-run');
  const room = flag('--room');
  const link = rest.filter((a) => a !== '--dry-run')[0];
  if (!link || !room) fail('Usage: pnpm add-video <youtube link> --room <room id> [--dry-run]');
  return { link, room, dryRun };
}

const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8')) as T;
const writeJson = (file: string, data: unknown) => fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);

async function youtube<T>(endpoint: string, params: Record<string, string>): Promise<T> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) fail('Set YOUTUBE_API_KEY to your YouTube Data API key first.');
  const res = await fetch(`${API}/${endpoint}?${new URLSearchParams(params)}`, { headers: { 'X-Goog-Api-Key': key } });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    fail(`YouTube said ${res.status}: ${body.error?.message ?? res.statusText}`);
  }
  return (await res.json()) as T;
}

async function main() {
  const { link, room, dryRun } = args();
  const parsed = parseYouTubeLink(link);
  if (!parsed) fail(`"${link}" doesn't look like a YouTube video link.`);

  const rooms = readJson<RoomsFile>(path.join(catalog, 'rooms.json')).rooms.map((r) => r.id);
  if (!rooms.includes(room)) fail(`There is no room "${room}". Rooms: ${rooms.join(', ')}`);
  const roomFile = path.join(catalog, 'videos', `${room}.json`);

  const videoFiles = fs.readdirSync(path.join(catalog, 'videos')).filter((f) => f.endsWith('.json'));
  for (const f of videoFiles) {
    const existing = readJson<VideosFile>(path.join(catalog, 'videos', f)).videos.find(
      (v) => v.id === `yt:${parsed.id}`,
    );
    if (existing) fail(`That video is already in the catalog, in videos/${f} (decision: ${existing.decision}).`);
  }

  const { items } = await youtube<{ items: ApiVideo[] }>('videos', {
    part: 'snippet,contentDetails,status,liveStreamingDetails',
    id: parsed.id,
  });
  const video = items[0];
  if (!video) fail('YouTube has no public video with that id. It may be private or deleted.');

  const check = checkVideo(video, parsed);
  console.log(`\n${video.snippet?.title ?? parsed.id}`);
  console.log(`by ${video.snippet?.channelTitle ?? 'unknown channel'}`);
  if (check.durationS !== null) console.log(`${Math.floor(check.durationS / 60)} min ${check.durationS % 60} s`);
  console.log(`Made for Kids: ${video.status?.madeForKids ? 'yes' : 'no'}`);
  for (const w of check.warnings) console.log(`! ${w}`);
  if (check.blockers.length) fail(`Can't add this video:\n  - ${check.blockers.join('\n  - ')}`);

  const today = localDay(new Date());
  const entry = draftEntry(video, check, room, today);
  // A video over 30 minutes is longer than the shortest session, so it gets parts drafted.
  if (entry.parts) {
    console.log(`\nIt is over 30 minutes, so it is split into ${entry.parts.length} parts:`);
    for (const p of entry.parts)
      console.log(`  ${formatPosition(p.start_s)} to ${formatPosition(p.end_s)}  ${p.title}`);
    console.log(`! ${entry.review_notes}`);
  }

  const channelsDir = path.join(catalog, 'channels');
  const channels = fs
    .readdirSync(channelsDir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => readJson<Channel>(path.join(channelsDir, f)));
  const known = channels.find((c) => c.id === entry.channel);
  if (known?.trust_tier === 'removed') fail(`${known.name} was removed from Geode, so its videos can't be added.`);

  let newChannel: { file: string; data: Channel } | undefined;
  if (!known) {
    const id = video.snippet?.channelId;
    if (!id) fail('YouTube did not say which channel the video is from.');
    const name = video.snippet?.channelTitle ?? id;
    let file = channelFileName(name, id);
    if (fs.existsSync(path.join(channelsDir, file)))
      file = `${file.replace(/\.json$/, '')}-${id.slice(-6).toLowerCase()}.json`;
    newChannel = { file, data: draftChannel(id, name, room, today) };
  }

  if (dryRun) {
    console.log('\nDry run, nothing written. The entry would be:\n');
    console.log(JSON.stringify(entry, null, 2));
    if (newChannel) console.log(`\nand a new channel file channels/${newChannel.file}`);
    return;
  }

  const roomData = readJson<VideosFile>(roomFile);
  roomData.videos.push(entry);
  writeJson(roomFile, roomData);
  if (newChannel)
    writeJson(path.join(channelsDir, newChannel.file), {
      $schema: '../schema/channel.schema.json',
      ...newChannel.data,
    });

  console.log(`\n✓ Added as pending to videos/${room}.json`);
  if (newChannel) console.log(`✓ New channel on probation: channels/${newChannel.file}`);
  console.log('\nBefore it can show in the app, a person needs to:');
  console.log('  1. Watch it.');
  console.log('  2. Write a calm title and a one-sentence summary (replace the TODO).');
  console.log('  3. Set age_fit, depth and stimulation, and add any sponsor_segments.');
  if (entry.parts) console.log('     Check the part breaks and titles, and clear review_notes once they are right.');
  if (newChannel) console.log('  4. Review the new channel and fill in its review_notes.');
  console.log(`  ${newChannel ? 5 : 4}. Change "decision" to "approved" and put your name in decided_by.\n`);
}

await main();
