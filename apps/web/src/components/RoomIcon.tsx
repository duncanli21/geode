import type { CSSProperties } from 'react';
import type { Room } from '@geode/shared';
import { Icon } from './Icon';
import { tintVars } from '../theme/tint';

/** A room's icon on its tint. In dark mode the tint is mixed down so it doesn't glare. */
export function RoomIcon({
  room,
  size = 56,
  iconSize = 30,
  radius = 14,
}: {
  room: Room;
  size?: number;
  iconSize?: number;
  radius?: number;
}) {
  const style = { ...tintVars(room.icon.tint), width: size, height: size, borderRadius: radius } as CSSProperties;
  return (
    <span className="room-icon" style={style}>
      <Icon path={room.icon.path} size={iconSize} width={1.6} />
    </span>
  );
}
