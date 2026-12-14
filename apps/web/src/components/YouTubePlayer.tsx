import { useEffect, useRef, useState } from 'react';
import { sponsorSkipTarget, type SponsorSegment } from '@geode/shared';
import { loadYouTubeApi, YT_STATE, type YTPlayer } from '../youtube';

/**
 * YouTube's official embedded player on the privacy-enhanced youtube-nocookie.com domain.
 * No autoplay: the kid presses play. When the video ends we leave at once, before YouTube
 * can show suggested videos. YouTube's own ads are never blocked or hidden.
 *
 * `start` and `end` play only part of the video, using the player's own start and end times.
 * Reaching `end` counts as the video ending.
 *
 * `onPlayer` hands over the player once it is ready, for our own buttons below it (see
 * DrawAlongControls), and `onPlaying` reports when it starts or stops playing.
 */
export function YouTubePlayer({
  videoId,
  start,
  end,
  captions,
  skipSegments,
  onEnded,
  onError,
  onSkip,
  onProgress,
  onPlayer,
  onPlaying,
}: {
  videoId: string;
  /** Where to start, in seconds. */
  start?: number;
  /** Where to stop, in seconds: the end of a part. Leave out to play to the end of the video. */
  end?: number;
  captions: boolean;
  /** Sponsor segments to jump past. Empty unless the parent turned skipping on. */
  skipSegments: SponsorSegment[];
  onEnded: () => void;
  onError: (code: number | 'load') => void;
  onSkip?: () => void;
  /** Where playback is now, in seconds, reported about twice a second while playing. */
  onProgress?: (seconds: number) => void;
  /** The player, once it is ready to take commands. */
  onPlayer?: (player: YTPlayer) => void;
  /** True when it starts playing, false when it is paused. Never called after the video ends. */
  onPlaying?: (playing: boolean) => void;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const cb = useRef({ onEnded, onError, onSkip, onProgress, onPlayer, onPlaying });
  cb.current = { onEnded, onError, onSkip, onProgress, onPlayer, onPlaying };

  useEffect(() => {
    let player: YTPlayer | undefined;
    let poll: ReturnType<typeof setInterval> | undefined;
    let cancelled = false;
    // Ending is reported once, whether YouTube says so or the clock reaches the end of the part.
    let ended = false;
    const finish = () => {
      if (ended) return;
      ended = true;
      cb.current.onEnded();
    };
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
            ...(start ? { start: Math.floor(start) } : {}),
            ...(end ? { end: Math.ceil(end) } : {}),
            cc_load_policy: captions ? 1 : 0,
            fs: 1,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              setReady(true);
              cb.current.onPlayer?.(e.target);
            },
            onStateChange: (e) => {
              if (e.data === YT_STATE.ENDED) finish();
              else if (ended) return;
              else if (e.data === YT_STATE.PLAYING) cb.current.onPlaying?.(true);
              else if (e.data === YT_STATE.PAUSED) cb.current.onPlaying?.(false);
            },
            onError: (e) => cb.current.onError(e.data),
          },
        });
        // Twice a second while playing: report the place, stop at the end of a part, and jump
        // past sponsor segments.
        poll = setInterval(() => {
          const p = player;
          if (!p || p.getPlayerState() !== YT_STATE.PLAYING) return;
          const now = p.getCurrentTime();
          cb.current.onProgress?.(now);
          // The end of a part: stop here, before the next part can start playing.
          if (end && now >= end - 0.25) {
            p.pauseVideo();
            finish();
            return;
          }
          const target = sponsorSkipTarget(now, skipSegments);
          if (target !== null) {
            p.seekTo(target, true);
            cb.current.onSkip?.();
          }
        }, 500);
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
  }, [videoId, start, end, captions, skipSegments]);

  return <div ref={holder} aria-busy={!ready} style={{ width: '100%', height: '100%' }} />;
}
