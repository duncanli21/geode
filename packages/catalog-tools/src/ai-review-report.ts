/**
 * Turns `pnpm ai-review` results into a markdown report for a person to read: one table per room,
 * like docs/review/2026-12-shortlist.md, then details for each video. It never touches the catalog.
 */
import { DID_NOT_WATCH, formatTime, type NormalisedReview, type ReviewInput } from './ai-review-prompt';

export interface ReviewResult {
  input: ReviewInput;
  review?: NormalisedReview;
  /** Why there's no review, when something went wrong. */
  error?: string;
}

export interface ReportMeta {
  /** YYYY-MM-DD */
  date: string;
  model: string;
  usage?: { input_tokens: number; output_tokens: number; cost_usd: number };
}

const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id.replace(/^yt:/, '')}`;
/** Keeps creator text from breaking a table row or adding markdown. */
const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
const linkText = (s: string) => cell(s).replace(/[[\]]/g, '');
/** The same, outside a table. */
const plain = (s: string) => s.replace(/\s+/g, ' ').replace(/[[\]]/g, '').trim();
const anchor = (id: string) =>
  `video-${id
    .replace(/^yt:/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')}`;

function facts(r: ReviewResult): string {
  const bits: string[] = [];
  if (r.input.durationS !== null) bits.push(`${Math.round(r.input.durationS / 60)} min`);
  if (r.review) bits.push(r.review.age_fit, r.review.stimulation);
  return bits.length ? ` (${bits.join(', ')})` : '';
}

function note(r: ReviewResult): string {
  if (!r.review) return `No AI draft: ${r.error ?? 'unknown error'}`;
  const concerns = r.review.concerns.map((c) => `${c.type}: ${c.reason}`);
  const text = concerns.length
    ? concerns.join('; ')
    : r.review.recommendation === 'ok'
      ? ''
      : r.review.recommendation_reason;
  return `${text}${text ? ' ' : ''}(confidence ${r.review.confidence})`.trim();
}

function mark(r: ReviewResult): string {
  if (!r.review) return '**error**';
  return r.review.recommendation === 'ok' ? 'ok' : `**${r.review.recommendation}**`;
}

const ORDER = { ok: 0, check: 1, skip: 2 } as const;

export function renderMarkdown(results: ReviewResult[], meta: ReportMeta): string {
  const lines: string[] = [];
  lines.push(`# AI review drafts, ${meta.date}`, '');
  lines.push(
    `\`pnpm ai-review\` asked Claude (\`${meta.model}\`) to draft a calm title, a summary, the age fit, depth and`,
    'stimulation, and any concerns for each pending video. **Nothing here is a decision**, and the catalog has not',
    'been changed. A person watches each video, then edits its entry by hand.',
    '',
    `> ${DID_NOT_WATCH}`,
    '',
    'Recommendations: **ok** means nothing in the metadata is a concern; **check** names something to look at;',
    '**skip** means the metadata alone suggests it doesn’t belong. The table shows the suggested title.',
    '',
  );
  if (meta.usage) {
    lines.push(
      `This run used ${meta.usage.input_tokens.toLocaleString('en-US')} input and ${meta.usage.output_tokens.toLocaleString('en-US')} output tokens (about $${meta.usage.cost_usd.toFixed(4)}).`,
      '',
    );
  }

  const rooms = new Map<string, ReviewResult[]>();
  for (const r of results) rooms.set(r.input.room.id, [...(rooms.get(r.input.room.id) ?? []), r]);
  for (const group of rooms.values()) {
    group.sort(
      (a, b) =>
        (a.review ? ORDER[a.review.recommendation] : 3) - (b.review ? ORDER[b.review.recommendation] : 3) ||
        a.input.channelName.localeCompare(b.input.channelName),
    );
    lines.push(`## ${group[0]!.input.room.name}`, '', '| | Video | Channel | Note |', '| --- | --- | --- | --- |');
    for (const r of group) {
      const title = r.review?.suggested_title ?? r.input.youtubeTitle;
      lines.push(
        `| ${mark(r)} | [${linkText(title)}](${watchUrl(r.input.id)})${facts(r)} | ${cell(r.input.channelName)} | ${cell(note(r))} [details](#${anchor(r.input.id)}) |`,
      );
    }
    lines.push('');
  }

  lines.push('## Details', '');
  for (const group of rooms.values()) {
    for (const r of group) lines.push(...details(r), '');
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

function details(r: ReviewResult): string[] {
  const { input, review } = r;
  const out = [
    `<a id="${anchor(input.id)}"></a>`,
    `### ${plain(review?.suggested_title ?? input.youtubeTitle)}`,
    '',
    `- Video: [${plain(input.youtubeTitle)}](${watchUrl(input.id)}) (\`${input.id}\`), ${plain(input.channelName)}, room ${input.room.id}`,
  ];
  if (review) {
    out.push(
      `- Read: title, description, tags${input.transcript !== undefined ? ', creator-published transcript' : ''}. Didn’t watch it.`,
    );
  } else {
    out.push(`- **No AI draft:** ${r.error ?? 'unknown error'}. Review it by hand.`);
    return out;
  }
  out.push(
    `- Recommendation: **${review.recommendation}**, confidence ${review.confidence}. ${review.recommendation_reason}`,
    `- Suggested: title “${review.suggested_title}”; age_fit \`${review.age_fit}\`, depth \`${review.depth}\`, stimulation \`${review.stimulation}\``,
    `- Summary: ${review.summary}`,
  );
  out.push(
    review.concerns.length
      ? `- Concerns:\n${review.concerns.map((c) => `  - ${c.type}: ${c.reason}`).join('\n')}`
      : '- Concerns: none found in the metadata.',
  );
  out.push(
    review.sponsor.status === 'unknown'
      ? '- Sponsor segments: unknown (the description gives no times).'
      : `- Sponsor segments (from the description’s timestamps): ${review.sponsor.segments
          .map(
            (s) =>
              `${formatTime(s.start_s)}–${formatTime(s.end_s)} (\`{ "start_s": ${s.start_s}, "end_s": ${s.end_s} }\`)`,
          )
          .join(', ')}`,
  );
  const checks = [
    'Watch it all: swearing and on-screen content can’t be seen from metadata.',
    ...review.human_must_check,
  ];
  out.push(`- A person must still check:\n${checks.map((c) => `  - ${c}`).join('\n')}`);
  if (review.adjustments.length) {
    out.push(`- The tool changed Claude’s answer:\n${review.adjustments.map((a) => `  - ${a}`).join('\n')}`);
  }
  return out;
}

/** The same results as JSON, for anyone who wants to process them. */
export function renderJson(results: ReviewResult[], meta: ReportMeta): string {
  return `${JSON.stringify(
    {
      ...meta,
      notice: DID_NOT_WATCH,
      videos: results.map((r) => ({
        id: r.input.id,
        room: r.input.room.id,
        channel: r.input.channelName,
        youtube_title: r.input.youtubeTitle,
        used_transcript: r.input.transcript !== undefined,
        ...(r.review ? { review: r.review } : { error: r.error }),
      })),
    },
    null,
    2,
  )}\n`;
}
