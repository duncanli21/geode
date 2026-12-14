import { useEffect, useState } from 'react';

/** A 4-digit PIN pad with big keys. Also accepts typing on a keyboard. */
export function PinPad({
  label,
  onComplete,
  error,
  disabled,
}: {
  label: string;
  onComplete: (pin: string) => void;
  error?: string | null;
  disabled?: boolean;
}) {
  const [pin, setPin] = useState('');

  const press = (d: string) => {
    // Ignore extra taps while a full PIN is being checked.
    if (disabled || pin.length >= 4) return;
    const next = pin + d;
    setPin(next);
    if (next.length === 4) {
      setTimeout(() => {
        onComplete(next);
        setPin('');
      }, 120);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') setPin((p) => p.slice(0, -1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="col gap-16">
      <p style={{ textAlign: 'center', fontWeight: 600 }} id="pin-label">
        {label}
      </p>
      <div className="pin-dots" role="status" aria-label={`${pin.length} of 4 digits entered`}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`pin-dot ${i < pin.length ? 'on' : ''}`} />
        ))}
      </div>
      {error ? (
        <p className="error" role="alert" style={{ textAlign: 'center' }}>
          {error}
        </p>
      ) : null}
      <div className="pin-pad" role="group" aria-labelledby="pin-label">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} type="button" onClick={() => press(d)} disabled={disabled}>
            {d}
          </button>
        ))}
        <span />
        <button type="button" onClick={() => press('0')} disabled={disabled}>
          0
        </button>
        <button type="button" aria-label="Delete" onClick={() => setPin(pin.slice(0, -1))} disabled={disabled}>
          ⌫
        </button>
      </div>
    </div>
  );
}
