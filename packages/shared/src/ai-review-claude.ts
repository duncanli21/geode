/**
 * The one call to Claude per video for `pnpm ai-review`. The client is passed in, so tests use a
 * fake and never touch the network.
 */
import type Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import {
  AI_REVIEW_MAX_TOKENS,
  AI_REVIEW_MODEL,
  ReviewOutputSchema,
  ReviewValidationError,
  buildPrompt,
  normaliseReview,
  type NormalisedReview,
  type ReviewInput,
} from './ai-review-prompt';

export type ClaudeClient = Pick<Anthropic, 'messages'>;

export interface ReviewCall {
  review: NormalisedReview;
  usage: { input_tokens: number; output_tokens: number };
}

export async function reviewWithClaude(client: ClaudeClient, input: ReviewInput): Promise<ReviewCall> {
  const prompt = buildPrompt(input);
  const response = await client.messages.create({
    model: AI_REVIEW_MODEL,
    max_tokens: AI_REVIEW_MAX_TOKENS,
    // Sorting short metadata into fixed categories doesn't need deep thinking.
    output_config: { effort: 'low', format: zodOutputFormat(ReviewOutputSchema) },
    system: prompt.system,
    messages: [{ role: 'user', content: prompt.user }],
  });
  const usage = { input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens };
  if (response.stop_reason === 'refusal') {
    throw new ReviewValidationError('Claude declined to review this one. A person should review it by hand.');
  }
  if (response.stop_reason === 'max_tokens') {
    throw new ReviewValidationError('The answer was cut off before it finished.');
  }
  // The answer is in the text blocks; thinking blocks (if any) come first and are skipped.
  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ReviewValidationError('The answer was not valid JSON.');
  }
  return { review: normaliseReview(raw, input), usage };
}
