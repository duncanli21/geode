import { useState } from 'react';
import { hashPin, makeSalt } from '@geode/shared';
import { PinPad } from './PinPad';

/**
 * Choosing a new parent PIN: type it once, then type it again to confirm.
 * If the two don't match, it shows `mismatchError` and starts over.
 * When they match, it hands back only a salted hash of the PIN, never the PIN itself.
 * Used by first-run setup and by "Change PIN" in parent settings.
 */
export function NewPinFlow({
  pickLabel,
  confirmLabel,
  mismatchError,
  onDone,
}: {
  /** Shown above the pad the first time, e.g. "Pick a 4-digit PIN". */
  pickLabel: string;
  /** Shown above the pad the second time, e.g. "Type the same PIN again". */
  confirmLabel: string;
  /** Shown when the second PIN is different from the first. */
  mismatchError: string;
  onDone: (pin: { hash: string; salt: string }) => void;
}) {
  // The first PIN typed, kept only until the second one is checked against it.
  const [firstPin, setFirstPin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <PinPad
      // A fresh pad for each step, so no half-typed digits carry over.
      key={firstPin ? 'confirm' : 'first'}
      label={firstPin ? confirmLabel : pickLabel}
      error={error}
      onComplete={async (p) => {
        if (!firstPin) {
          setFirstPin(p);
          setError(null);
          return;
        }
        if (p !== firstPin) {
          setFirstPin(null);
          setError(mismatchError);
          return;
        }
        const salt = makeSalt();
        onDone({ salt, hash: await hashPin(p, salt) });
      }}
    />
  );
}
