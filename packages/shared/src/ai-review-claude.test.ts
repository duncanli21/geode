import { describe, expect, it, vi } from 'vitest';
import { reviewWithClaude, type ClaudeClient } from './ai-review-claude';
import { AI_REVIEW_MODEL, ReviewValidationError, SYSTEM_PROMPT, type ReviewInput } from './ai-review-prompt';

const input: ReviewInput = {
  id: 'yt:abcdefghijk',
  room: { id: 'space', name: 'Space', blurb: 'Rockets, planets and what is out there.' },
  channelName: 'Some Channel',
  youtubeTitle: 'Rockets!',
  description: 'How rockets work.',
  tags: [],
  durationS: 600,
};

const answer = {
  suggested_title: 'How rockets work',
  summary: 'A short explainer on how rockets push themselves into space.',
  age_fit: '10+',
  depth: 'intro',
  stimulation: 'calm',
  concerns: [],
  sponsor: { status: 'unknown', segments: [] },
  recommendation: 'ok',
  recommendation_reason: 'Nothing in the metadata is a concern.',
  confidence: 'medium',
  human_must_check: [],
};

/** A stand-in for the Anthropic client, so nothing reaches the network. */
function fakeClient(response: object) {
  const create = vi.fn().mockResolvedValue({ usage: { input_tokens: 900, output_tokens: 300 }, ...response });
  return { client: { messages: { create } } as unknown as ClaudeClient, create };
}

describe('reviewWithClaude', () => {
  it('sends the prompt with the cheap model, low effort and a JSON schema, and reads the answer', async () => {
    const { client, create } = fakeClient({
      stop_reason: 'end_turn',
      content: [
        { type: 'thinking', thinking: '', signature: 'x' },
        { type: 'text', text: JSON.stringify(answer) },
      ],
    });
    const { review, usage } = await reviewWithClaude(client, input);
    expect(review.suggested_title).toBe('How rockets work');
    expect(usage).toEqual({ input_tokens: 900, output_tokens: 300 });

    const params = create.mock.calls[0]![0];
    expect(params.model).toBe(AI_REVIEW_MODEL);
    expect(params.model).toBe('claude-haiku-5-5');
    expect(params.system).toBe(SYSTEM_PROMPT);
    expect(params.messages).toHaveLength(1);
    expect(params.messages[0].content).toContain('<youtube_title>Rockets!</youtube_title>');
    expect(params.output_config.effort).toBe('low');
    expect(params.output_config.format.type).toBe('json_schema');
    expect(params.output_config.format.schema.properties.age_fit.enum).toEqual(['10+', '12+', 'excluded']);
    expect(params).not.toHaveProperty('temperature');
  });

  it('reports a refusal, a cut-off answer, broken JSON and bad values as review errors', async () => {
    const cases = [
      { stop_reason: 'refusal', content: [] },
      { stop_reason: 'max_tokens', content: [{ type: 'text', text: '{"suggested' }] },
      { stop_reason: 'end_turn', content: [{ type: 'text', text: 'not json' }] },
      { stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({ ...answer, depth: 'medium' }) }] },
    ];
    for (const c of cases) {
      await expect(reviewWithClaude(fakeClient(c).client, input)).rejects.toBeInstanceOf(ReviewValidationError);
    }
  });
});
