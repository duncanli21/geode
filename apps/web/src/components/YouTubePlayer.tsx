import { useEffect, useRef, useState } from 'react';
import { sponsorSkipTarget, type SponsorSegment } from '@geode/shared';
import { loadYouTubeApi, YT_STATE, type YTPlayer } from '../youtube';

/**
 * YouTube's official embedded player on the privacy-enhanced youtube-nocookie.com domain.
 * No autoplay: the kid presses play. When the video ends we leave at once, before YouTube
 * can show suggested videos. YouTube's own ads are never blocked or hidden.
 */
export function YouTubePlayer({ videoId, captions, skipSegments, onEnded, onError, onSkip }: {
  videoId: string;
  captions: boolean;
  /** Sponsor segments to jump past. Empty unless the parent turned skipping on. */
  skipSegments: SponsorSegment[];
  onEnded: () => void;
  onError: (code: number | 'load') => void;
  onSkip?: () => void;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const cb = useRef({ onEnded, onError, onSkip });
  cb.current = { onEnded, onError, onSkip };

  useEffect(() => {
    let player: YTPlayer | undefined;
    let poll: ReturnType<typeof setInterval> | undefined;
    let cancelled = false;
    const el = document.createElement('div');
    holder.current?.appendChild(el);

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled) return;
        player = new YT.Player(el, {
          host: 'https://www.youtube-nocookie.com',
          videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 0,
            rel: 0,
            playsinline: 1,
            iv_load_policy: 3,
            cc_load_policy: captions ? 1 : 0,
            fs: 1,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: () => setReady(true),
            onStateChange: (e) => {
              if (e.data === YT_STATE.ENDED) cb.current.onEnded();
            },
            onError: (e) => cb.current.onError(e.data),
          },
        });
        if (skipSegments.length) {
          poll = setInterval(() => {
            const p = player;
            if (!p || p.getPlayerState() !== YT_STATE.PLAYING) return;
            const target = sponsorSkipTarget(p.getCurrentTime(), skipSegments);
            if (target !== null) {
              p.seekTo(target, true);
              cb.current.onSkip?.();
            }
          }, 500);
        }
      })
      .catch(() => !cancelled && cb.current.onError('load'));

    return () => {
      cancelled = true;
      if (poll) clearInterval(poll);
      try {
        player?.destroy();
      } catch {
        /* already gone */
      }
      el.remove();
    };
  }, [videoId, captions, skipSegments]);

  return <div ref={holder} aria-busy={!ready} style={{ width: '100%', height: '100%' }} />;
}
