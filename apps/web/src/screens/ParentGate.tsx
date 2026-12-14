import { useEffect, useState } from 'react';
import { verifyPin, type Settings } from '@geode/shared';
import { PinPad } from '../components/PinPad';
import { loadPinLockout, savePinLockout } from '../db';

const LOCKOUT_AFTER = 5;
const LOCKOUT_SECONDS = 30;

export function ParentGate({
  settings,
  onUnlock,
  onCancel,
}: {
  settings: Settings;
  onUnlock: () => void;
  onCancel: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [fails, setFails] = useState(0);
  const [waitUntil, setWaitUntil] = useState(0);
  // The PIN pad stays off until the saved wrong tries are read, so they can't be skipped.
  const [loaded, setLoaded] = useState(false);
  const [, tick] = useState(0);
  const waiting = waitUntil > Date.now();

  // Wrong tries are saved, so going Back or reloading doesn't reset the wait.
  useEffect(() => {
    let live = true;
    void loadPinLockout().then((l) => {
      if (!live) return;
      setFails(l.fails);
      // If the device clock was moved back, never wait longer than one normal wait.
      setWaitUntil(Math.min(l.waitUntil, Date.now() + LOCKOUT_SECONDS * 1000));
      setLoaded(true);
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [waiting]);

  return (
    <main className="screen narrow parent">
      <div className="col gap-8">
        <h1>Parents only</h1>
        <p className="muted">Enter your PIN to open settings.</p>
      </div>
      <PinPad
        label="Your 4-digit PIN"
        disabled={waiting || !loaded}
        error={waiting ? `Too many tries. Wait ${Math.ceil((waitUntil - Date.now()) / 1000)} seconds.` : error}
        onComplete={async (pin) => {
          if (await verifyPin(pin, settings.pinSalt, settings.pinHash)) {
            // The right PIN clears the wrong tries.
            await savePinLockout({ fails: 0, waitUntil: 0 });
            return onUnlock();
          }
          const f = fails + 1;
          const until = f % LOCKOUT_AFTER === 0 ? Date.now() + LOCKOUT_SECONDS * 1000 : waitUntil;
          setFails(f);
          setWaitUntil(until);
          void savePinLockout({ fails: f, waitUntil: until });
          setError('That PIN didn’t match. Try again.');
        }}
      />
      <button type="button" className="btn btn-big" onClick={onCancel}>
        Back
      </button>
    </main>
  );
}
