import { MAX_ROOMS_ON, MIN_ITEMS_TO_SHOW, roomItemCount, roomSuits, type Settings } from '@geode/shared';
import { catalog } from '../catalog';
import { RoomIcon } from './RoomIcon';

type Filters = Pick<Settings, 'ageBand' | 'depth' | 'games'>;

/**
 * The parent's list of rooms for one age band. Up to MAX_ROOMS_ON can be on. Rooms without enough videos yet
 * can still be turned on; they stay hidden from the kid until they fill up.
 */
export function RoomPicker({
  filters,
  rooms,
  onChange,
}: {
  filters: Filters;
  rooms: string[];
  onChange: (rooms: string[]) => void;
}) {
  const forAge = catalog.rooms.filter((r) => roomSuits(r, filters.ageBand));
  const onCount = rooms.filter((id) => forAge.some((r) => r.id === id)).length;
  const full = onCount >= MAX_ROOMS_ON;

  return (
    <div className="col gap-8">
      <p className="muted small" aria-live="polite">
        {onCount} of {MAX_ROOMS_ON} on. {full ? 'Turn one off to pick another.' : ''}
      </p>
      <ul className="room-picker">
        {forAge.map((r) => {
          const on = rooms.includes(r.id);
          const count = roomItemCount(catalog, filters, r.id);
          const needed = r.minItemsToShow ?? MIN_ITEMS_TO_SHOW;
          const note =
            count === 0
              ? 'No videos yet'
              : count < needed
                ? `${count} videos so far; shows at ${needed}`
                : `${count} videos`;
          return (
            <li key={r.id}>
              <label className="check">
                <input
                  type="checkbox"
                  checked={on}
                  disabled={!on && full}
                  onChange={(e) =>
                    onChange(
                      catalog.rooms
                        .map((x) => x.id)
                        .filter((id) => (id === r.id ? e.target.checked : rooms.includes(id))),
                    )
                  }
                />
                <RoomIcon room={r} size={36} iconSize={20} radius={10} />
                <span className="col">
                  <span>{r.name}</span>
                  <span className="muted small" style={{ fontWeight: 400 }}>
                    {note}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
