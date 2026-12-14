/**
 * The reviewer's helper ("option 3"). For each pending video it reads what we're allowed to read
 * from YouTube's Data API (title, description, tags, chapter timestamps), plus a transcript the
 * creator published if you pass one, and asks Claude to draft a calm title, summary, age fit,
 * depth, stimulation and concerns. It writes a markdown report (and a JSON copy) for a person.
 * It never writes to the catalog, and Claude never watches the video.
 *
 *   pnpm ai-review                                   # every pending video
 *   pnpm ai-review --room space                      # one room
 *   pnpm ai-review --video yt:VIDEO_ID               # one video (repeatable)
 *   pnpm ai-review --transcript yt:VIDEO_ID=t.txt    # a creator-published transcript (repeatable)
 *   pnpm ai-review --out docs/review/my-review.md    # default: .cache/ai-review/ai-review-<date>.md
 *   pnpm ai-review --dry-run                         # print what would be sent; don't call Claude
 *
 * The default location is ignored by git, so a draft is never committed by accident. Write or
 * move a report worth keeping to docs/review/ on purpose.
 *
 * Needs YOUTUBE_API_KEY and (except for --dry-run) ANTHROPIC_API_KEY in the environment. Keys
 * are only read from the environment and never written anywhere.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { reviewWithClaude } from '../src/ai-review-claude';
import {
  AI_REVIEW_MODEL,
  DID_NOT_WATCH,
  ESTIMATED_OUTPUT_TOKENS,
  buildPrompt,
  estimateCost,
  estimateTokens,
  type ReviewInput,
} from '../src/ai-review-prompt';
import { renderJson, renderMarkdown, type ReviewResult } from '../src/ai-review-report';
import { localDay } from '../src/time';
import type { Channel, RoomsFile, VideoEntry, VideosFile } from '../src/types';
import { parseIsoDuration } from '../src/youtube-check';
import { fetchVideoMetadata } from '../src/youtube-api';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const catalog = path.join(root, 'catalog');

function fail(message: string): never {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
}

const USAGE =
  'Usage: pnpm ai-review [--room <id>] [--video yt:ID]... [--transcript yt:ID=file.txt]... [--out file.md] [--dry-run]';

function args() {
  const argv = process.argv.slice(2);
  const videos: string[] = [];
  const transcripts = new Map<string, string>();
  let room: string | undefined;
  let out: string | undefined;
  let dryRun = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    const value = () => argv[++i] ?? fail(`${a} needs a value. ${USAGE}`);
    if (a === '--dry-run') dryRun = true;
    else if (a === '--room') room = value();
    else if (a === '--out') out = value();
    else if (a === '--video') {
      const v = value();
      if (!/^yt:[A-Za-z0-9_-]{11}$/.test(v)) fail(`--video wants yt: plus an 11-character id, not "${v}".`);
      videos.push(v);
    } else if (a === '--transcript') {
      const m = /^(yt:[A-Za-z0-9_-]{11})=(.+)$/.exec(value());
      if (!m) fail(`--transcript wants yt:ID=path.txt. ${USAGE}`);
      transcripts.set(m[1]!, m[2]!);
    } else if (a === '--help' || a === '-h') {
      console.log(USAGE);
      process.exit(0);
    } else fail(`Unknown option "${a}". ${USAGE}`);
  }
  return { videos, transcripts, room, out, dryRun };
}

const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8')) as T;

async function main() {
  const opts = args();
  const youtubeKey = process.env.YOUTUBE_API_KEY;
  if (!youtubeKey) fail('Set YOUTUBE_API_KEY to your YouTube Data API key first.');
  if (!opts.dryRun && !process.env.ANTHROPIC_API_KEY) {
    fail('Set ANTHROPIC_API_KEY to your Anthropic API key first (or add --dry-run to only see the prompts).');
  }

  const rooms = readJson<RoomsFile>(path.join(catalog, 'rooms.json')).rooms;
  if (opts.room && !rooms.some((r) => r.id === opts.room)) fail(`No room called ${opts.room} in rooms.json.`);
  const channels = new Map<string, Channel>();
  for (const f of fs.readdirSync(path.join(catalog, 'channels')).filter((f) => f.endsWith('.json'))) {
    const c = readJson<Channel>(path.join(catalog, 'channels', f));
    channels.set(c.id, c);
  }
  const all: VideoEntry[] = [];
  for (const f of fs.readdirSync(path.join(catalog, 'videos')).filter((f) => f.endsWith('.json'))) {
    all.push(...readJson<VideosFile>(path.join(catalog, 'videos', f)).videos);
  }

  for (const id of [...opts.videos, ...opts.transcripts.keys()]) {
    if (!all.some((v) => v.id === id)) fail(`${id} isn't in the catalog. Add it as pending first (pnpm add-video).`);
  }
  // --video picks any catalog video; otherwise every pending one. --room narrows either.
  const picked = all.filter(
    (v) =>
      (opts.videos.length ? opts.videos.includes(v.id) : v.decision === 'pending' && !v.sample) &&
      (!opts.room || v.rooms.includes(opts.room)),
  );
  if (!picked.length) fail('No videos to review. Pending videos are the default; use --video for any other.');

  console.log(`Fetching metadata for ${picked.length} video(s) from YouTube…`);
  const meta = await fetchVideoMetadata(
    picked.map((v) => v.id.replace(/^yt:/, '')),
    youtubeKey,
  );

  const inputs: ReviewInput[] = [];
  const results: ReviewResult[] = [];
  for (const v of picked) {
    const roomId = opts.room ?? v.rooms[0]!;
    const room = rooms.find((r) => r.id === roomId);
    const base = {
      id: v.id,
      room: { id: roomId, name: room?.name ?? roomId, blurb: room?.blurb ?? '' },
      channelName: channels.get(v.channel)?.name ?? v.channel,
    };
    const m = meta.get(v.id.replace(/^yt:/, ''));
    if (!m) {
      results.push({
        input: { ...base, youtubeTitle: v.title, description: '', tags: [], durationS: v.duration_s },
        error: 'YouTube returned nothing for it (deleted, private, or a wrong id)',
      });
      continue;
    }
    const transcriptFile = opts.transcripts.get(v.id);
    let transcript: string | undefined;
    if (transcriptFile) {
      try {
        transcript = fs.readFileSync(path.resolve(transcriptFile), 'utf8');
      } catch {
        fail(`Couldn't read the transcript file ${transcriptFile}.`);
      }
    }
    inputs.push({
      ...base,
      youtubeTitle: m.snippet?.title ?? v.title,
      description: m.snippet?.description ?? '',
      tags: m.snippet?.tags ?? [],
      durationS: m.contentDetails?.duration ? parseIsoDuration(m.contentDetails.duration) : v.duration_s,
      ...(transcript !== undefined ? { transcript } : {}),
    });
  }

  const inputTokens = inputs.reduce((n, i) => {
    const p = buildPrompt(i);
    return n + estimateTokens(p.system) + estimateTokens(p.user);
  }, 0);
  const outputTokens = inputs.length * ESTIMATED_OUTPUT_TOKENS;
  console.log(
    `\nAbout ${inputTokens.toLocaleString('en-US')} input tokens and ${outputTokens.toLocaleString('en-US')} output tokens ` +
      `for ${inputs.length} video(s) with ${AI_REVIEW_MODEL}: roughly $${estimateCost(inputTokens, outputTokens).toFixed(4)}.`,
  );
  console.log(DID_NOT_WATCH);

  if (opts.dryRun) {
    if (inputs[0]) console.log(`\n=== System prompt (the same for every video) ===\n${buildPrompt(inputs[0]).system}`);
    for (const i of inputs) console.log(`\n=== ${i.id} ===\n${buildPrompt(i).user}`);
    console.log('\nDry run: nothing was sent to Claude and no report was written.');
    return;
  }

  // One at a time: slow, but gentle on rate limits and easy to stop with Ctrl-C.
  const client = new Anthropic();
  const used = { input_tokens: 0, output_tokens: 0 };
  for (const [n, input] of inputs.entries()) {
    process.stdout.write(`[${n + 1}/${inputs.length}] ${input.id} ${input.youtubeTitle.slice(0, 50)}… `);
    try {
      const { review, usage } = await reviewWithClaude(client, input);
      used.input_tokens += usage.input_tokens;
      used.output_tokens += usage.output_tokens;
      results.push({ input, review });
      console.log(review.recommendation);
    } catch (e) {
      if (e instanceof Anthropic.AuthenticationError) fail('Anthropic rejected the API key. Check ANTHROPIC_API_KEY.');
      const message = e instanceof Anthropic.APIError ? `the API said ${e.status}: ${e.message}` : (e as Error).message;
      results.push({ input, error: message });
      console.log(`failed: ${message}`);
    }
  }

  const today = localDay(new Date());
  const outFile = path.resolve(opts.out ?? path.join(root, '.cache/ai-review', `ai-review-${today}.md`));
  const reportMeta = {
    date: today,
    model: AI_REVIEW_MODEL,
    usage: { ...used, cost_usd: estimateCost(used.input_tokens, used.output_tokens) },
  };
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, renderMarkdown(results, reportMeta));
  const jsonFile = outFile.replace(/\.md$/i, '') + '.json';
  fs.writeFileSync(jsonFile, renderJson(results, reportMeta));
  const show = (f: string) => (path.relative(process.cwd(), f).startsWith('..') ? f : path.relative(process.cwd(), f));
  console.log(
    `\nWrote ${show(outFile)} and ${show(jsonFile)}. ` +
      `Used ${used.input_tokens} input and ${used.output_tokens} output tokens (about $${reportMeta.usage.cost_usd.toFixed(4)}).` +
      '\nThe catalog was not changed. A person watches each video and decides.',
  );
}

await main();
