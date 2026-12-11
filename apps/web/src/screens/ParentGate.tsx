import { useEffect, useState } from 'react';
import { verifyPin, type Settings } from '@kids-video/shared';
import { PinPad } from '../components/PinPad';

const LOCKOUT_AFTER = 5;
const LOCKOUT_SECONDS = 30;

export function ParentGate({ settings, onUnlock, onCancel }: { settings: Settings; onUnlock: () => void; onCancel: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [fails, setFails] = useState(0);
  const [waitUntil, setWaitUntil] = useState(0);
  const [, tick] = useState(0);
  const waiting = waitUntil > Date.now();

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
        disabled={waiting}
        error={waiting ? `Too many tries. Wait ${Math.ceil((waitUntil - Date.now()) / 1000)} seconds.` : error}
        onComplete={async (pin) => {
          if (await verifyPin(pin, settings.pinSalt, settings.pinHash)) return onUnlock();
          const f = fails + 1;
          setFails(f);
          if (f % LOCKOUT_AFTER === 0) setWaitUntil(Date.now() + LOCKOUT_SECONDS * 1000);
          setError('That PIN didn’t match. Try again.');
        }}
      />
      <button type="button" className="btn btn-big" onClick={onCancel}>Back</button>
    </main>
  );
}
