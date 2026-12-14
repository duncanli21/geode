import type { CSSProperties } from 'react';
import type { Room, VideoEntry } from '@geode/shared';
import { youtubeId } from '@geode/shared';
import { Icon } from './Icon';
import { tintVars } from '../theme/tint';

/**
 * A still frame from the middle of the video (YouTube's auto-generated hq2 frame),
 * not the creator's clickbait thumbnail. Samples show the room icon instead.
 *
 * Note: the image loads from YouTube's image server (i.ytimg.com) as soon as the card shows,
 * before anything is played, so YouTube sees that request.
 */
export function Still({ video, room }: { video: VideoEntry; room: Room }) {
  if (video.sample) {
    return (
      <div className="still" style={tintVars(room.icon.tint)}>
        <Icon path={room.icon.path} size={56} width={1.4} />
        <span className="still-label">Sample</span>
      </div>
    );
  }
  return (
    <div
      className="still"
      role="img"
      aria-label="Still frame from the video"
      style={
        {
          ...tintVars(room.icon.tint),
          backgroundImage: `url(https://i.ytimg.com/vi/${youtubeId(video.id)}/hq2.jpg)`,
        } as CSSProperties
      }
    />
  );
}
