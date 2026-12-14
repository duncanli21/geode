import type { AgeBand } from '@geode/shared';

/** The age bands a parent can pick, with the words shown on each button. */
const AGE_BANDS: [AgeBand, string][] = [
  ['10-11', '10 to 11'],
  ['12-14', '12 to 14'],
];

/**
 * The "how old is your kid?" choice. It comes in two looks:
 * - "big": one large button per age band, stacked. Tapping one picks it and moves on (first-run setup).
 * - "toggle": a row of buttons where the current band shows as pressed (parent settings).
 */
export function AgeBandChoice({
  look,
  value,
  onChoose,
}: {
  look: 'big' | 'toggle';
  /** The band picked now, if any. The "toggle" look shows it as pressed. */
  value?: AgeBand | null;
  onChoose: (band: AgeBand) => void;
}) {
  if (look === 'big') {
    return (
      <div className="col gap-12">
        {AGE_BANDS.map(([band, label]) => (
          <button
            key={band}
            type="button"
            className="btn btn-big"
            style={{ justifyContent: 'flex-start' }}
            onClick={() => onChoose(band)}
          >
            {label}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className="seg" role="group" aria-label="Age">
      {AGE_BANDS.map(([band, label]) => (
        <button key={band} type="button" aria-pressed={value === band} onClick={() => onChoose(band)}>
          {label}
        </button>
      ))}
    </div>
  );
}
