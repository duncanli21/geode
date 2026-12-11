import type { Room, VideoEntry } from '@kids-video/shared';
import { youtubeId } from '@kids-video/shared';
import { Icon } from './Icon';

/**
 * A still frame from the middle of the video (YouTube's auto-generated hq2 frame),
 * not the creator's clickbait thumbnail. Samples show the room icon instead.
 */
export function Still({ video, room }: { video: VideoEntry; room: Room }) {
  if (video.sample) {
    return (
      <div className="still" style={{ background: room.icon.tint }}>
        <Icon path={room.icon.path} size={56} stroke="#234F4B" width={1.4} />
        <span className="still-label">Sample</span>
      </div>
    );
  }
  return (
    <div
      className="still"
      role="img"
      aria-label="Still frame from the video"
      style={{ backgroundColor: room.icon.tint, backgroundImage: `url(https://i.ytimg.com/vi/${youtubeId(video.id)}/hq2.jpg)` }}
    />
  );
}
