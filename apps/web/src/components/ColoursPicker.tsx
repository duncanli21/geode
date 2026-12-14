import { useEffect, useRef } from 'react';
import type { PaletteId } from '@geode/shared';
import { PALETTES, swatch } from '../theme/palettes';
import { isDarkNow } from '../theme/theme';
import { Icon } from './Icon';
import { KidHeading } from './KidHeading';

/** Lets a kid pick a colour theme. Purely for fun: every theme is there from the start. */
export function ColoursPicker({
  current,
  onPick,
  onClose,
}: {
  current: PaletteId;
  onPick: (id: PaletteId) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal?.();
  }, []);
  const dark = isDarkNow();
  // Close the dialog properly (so the page behind is usable again); its close event tells the parent.
  const close = () => (ref.current?.open ? ref.current.close() : onClose());
  return (
    <dialog ref={ref} className="picker" aria-labelledby="colours-title" onClose={onClose}>
      <div className="row between center-y gap-12">
        <div id="colours-title">
          <KidHeading sayKey="colours" say={{ line: 'colours.title' }}>
            Colours
          </KidHeading>
        </div>
        <button type="button" className="btn icon-btn" aria-label="Close" onClick={close}>
          <Icon name="close" size={20} />
        </button>
      </div>
      <ul className="swatches">
        {PALETTES.map((p) => {
          const c = swatch(p, dark);
          const on = p.id === current;
          return (
            <li key={p.id}>
              <button
                type="button"
                className={`swatch ${on ? 'on' : ''}`}
                aria-pressed={on}
                onClick={() => onPick(p.id)}
              >
                <span className="swatch-art" aria-hidden="true" style={{ background: c.bg }}>
                  <span style={{ background: c.card, borderColor: c.soft }} />
                  <span style={{ background: c.accent }} />
                </span>
                <span className="swatch-name">{p.name}</span>
                {on ? <Icon name="check" size={18} /> : null}
              </button>
            </li>
          );
        })}
      </ul>
    </dialog>
  );
}
