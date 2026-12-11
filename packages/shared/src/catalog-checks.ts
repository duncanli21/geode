import type { Channel, RoomsFile, VideosFile } from './types';
import { checkParts } from './parts';

export interface LoadedCatalog {
  rooms: RoomsFile | undefined;
  channels: { file: string; data: Channel }[];
  videoFiles: { file: string; name: string; data: VideosFile }[];
}

/** Checks a schema can't express: that rooms, channels and videos point at each other correctly. */
export function checkCatalogLinks(c: LoadedCatalog): string[] {
  const problems: string[] = [];
  if (!c.rooms) return problems;
  const roomIds = new Set<string>();
  for (const r of c.rooms.rooms) {
    if (roomIds.has(r.id)) problems.push(`rooms.json: room id "${r.id}" is used twice`);
    roomIds.add(r.id);
  }
  const gameIds = new Set(c.rooms.games.map((g) => g.id));
  const followAlongRooms = new Set(c.rooms.rooms.filter((r) => r.followAlong).map((r) => r.id));

  const channelIds = new Set<string>();
  for (const { file, data } of c.channels) {
    if (channelIds.has(data.id)) problems.push(`${file}: channel id "${data.id}" is used twice`);
    channelIds.add(data.id);
    for (const r of data.rooms) if (!roomIds.has(r)) problems.push(`${file}: unknown room "${r}"`);
    if (data.id.startsWith('yt:SAMPLE-') !== Boolean(data.sample)) {
      problems.push(`${file}: sample channels must use a yt:SAMPLE- id and "sample": true, and real ones neither`);
    }
  }

  const videoIds = new Set<string>();
  for (const { file, name, data } of c.videoFiles) {
    if (data.room !== name) problems.push(`${file}: "room" is "${data.room}" but the file is named ${name}.json`);
    if (!roomIds.has(data.room)) problems.push(`${file}: unknown room "${data.room}"`);
    data.videos.forEach((v, i) => {
      const at = `${file}: videos[${i}] (${v.id})`;
      if (videoIds.has(v.id)) problems.push(`${at}: this video id appears more than once in the catalog`);
      videoIds.add(v.id);
      if (!v.rooms.includes(data.room)) problems.push(`${at}: is in ${name}.json but "${data.room}" is not in its rooms`);
      for (const r of v.rooms) if (!roomIds.has(r)) problems.push(`${at}: unknown room "${r}"`);
      if (!channelIds.has(v.channel)) problems.push(`${at}: channel "${v.channel}" has no file in catalog/channels`);
      // A follow-along video starts with a Get ready step that shows what to fetch.
      const followRoom = v.rooms.find((r) => followAlongRooms.has(r));
      if (followRoom && v.decision !== 'rejected' && !v.supplies?.length) {
        problems.push(`${at}: is in the follow-along room "${followRoom}", so it needs "supplies"`);
      }
      if (v.game && !gameIds.has(v.game)) problems.push(`${at}: unknown game "${v.game}" (add it to rooms.json games)`);
      if (v.id.startsWith('yt:SAMPLE-') !== Boolean(v.sample)) {
        problems.push(`${at}: sample videos must use a yt:SAMPLE- id and "sample": true, and real ones neither`);
      }
      if (v.decision === 'approved' && /\bTODO\b/.test(`${v.title} ${v.summary}`)) {
        problems.push(`${at}: is approved but its title or summary still says TODO`);
      }
      if (v.decision === 'approved' && v.review_notes && /\bTODO\b/.test(v.review_notes)) {
        problems.push(`${at}: is approved but its review_notes still say TODO`);
      }
      if (v.parts) for (const p of checkParts(v.parts, v.duration_s)) problems.push(`${at}: ${p}`);
      for (const s of v.sponsor_segments) {
        if (s.end_s <= s.start_s) problems.push(`${at}: sponsor segment ends before it starts`);
        if (s.end_s > v.duration_s) problems.push(`${at}: sponsor segment runs past the end of the video`);
      }
    });
  }
  return problems;
}
