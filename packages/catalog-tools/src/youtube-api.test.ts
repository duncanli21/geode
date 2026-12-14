import { describe, expect, it, vi } from 'vitest';
import { fetchVideoMetadata, youtubeGet } from './youtube-api';

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

describe('YouTube API wrapper', () => {
  it('sends the key in a header, never in the URL', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(ok({ items: [] }));
    await youtubeGet('videos', { id: 'x' }, 'SECRET', fetchImpl);
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe('https://youtube.googleapis.com/youtube/v3/videos?id=x');
    expect(url).not.toContain('SECRET');
    expect(init.headers).toEqual({ 'X-Goog-Api-Key': 'SECRET' });
  });

  it('explains YouTube errors', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ error: { message: 'quota' } }), { status: 403 }));
    await expect(youtubeGet('videos', {}, 'k', fetchImpl)).rejects.toThrow('YouTube said 403: quota');
  });

  it('asks only for snippet and contentDetails, 50 videos per call', async () => {
    const ids = Array.from({ length: 51 }, (_, i) => `id${String(i).padStart(9, '0')}`);
    const fetchImpl = vi.fn().mockImplementation(async (url: string) => {
      const asked = new URL(url).searchParams.get('id')!.split(',');
      return ok({ items: asked.slice(0, 2).map((id) => ({ id, snippet: { title: `T ${id}` } })) });
    });
    const got = await fetchVideoMetadata(ids, 'k', fetchImpl);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const first = new URL(fetchImpl.mock.calls[0]![0]);
    expect(first.searchParams.get('part')).toBe('snippet,contentDetails');
    expect(first.searchParams.get('id')!.split(',')).toHaveLength(50);
    expect(got.size).toBe(3);
    expect(got.get('id000000050')?.snippet?.title).toBe('T id000000050');
  });
});
