import { useState } from 'react';
import { APP_NAME, defaultSettings, hashPin, makeSalt, type AgeBand, type Settings } from '@kids-video/shared';
import { allRoomIds, catalog, defaultGames } from '../catalog';
import { PinPad } from '../components/PinPad';
import { Icon } from '../components/Icon';
import { YouTubeNotice } from '../components/YouTubeNotice';

/** First run: PIN, age band, rooms. Everything else starts at a sensible default. */
export function Setup({ onDone, onGuide }: { onDone: (s: Settings) => void; onGuide: () => void }) {
  const [step, setStep] = useState(1);
  const [firstPin, setFirstPin] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pin, setPin] = useState<{ hash: string; salt: string } | null>(null);
  const [ageBand, setAgeBand] = useState<AgeBand | null>(null);
  const [rooms, setRooms] = useState<string[]>(allRoomIds);

  const header = (
    <div className="col gap-12">
      <p className="muted small">Setup · step {step} of 3</p>
      <div className="steps" aria-hidden="true">
        {[1, 2, 3].map((i) => <span key={i} className={i <= step ? 'on' : ''} />)}
      </div>
    </div>
  );

  if (step === 1) {
    return (
      <main className="screen narrow parent">
        {header}
        <div className="col gap-8">
          <h1>Welcome to {APP_NAME}</h1>
          <p className="muted">Three quick steps, then hand it to your kid. First, pick a PIN only you know. It keeps settings locked.</p>
        </div>
        <PinPad
          key={firstPin ? 'confirm' : 'first'}
          label={firstPin ? 'Type the same PIN again' : 'Pick a 4-digit PIN'}
          error={pinError}
          onComplete={async (p) => {
            if (!firstPin) {
              setFirstPin(p);
              setPinError(null);
              return;
            }
            if (p !== firstPin) {
              setFirstPin(null);
              setPinError('Those didn’t match. Pick a PIN again.');
              return;
            }
            const salt = makeSalt();
            setPin({ salt, hash: await hashPin(p, salt) });
            setStep(2);
          }}
        />
        <p className="muted small">Nothing you set here leaves this device. There are no accounts.</p>
      </main>
    );
  }

  if (step === 2) {
    return (
      <main className="screen narrow parent">
        {header}
        <div className="col gap-8">
          <h1>How old is your kid?</h1>
          <p className="muted">This decides which videos show up. You can change it later.</p>
        </div>
        <div className="col gap-12">
          {([['10-11', '10 to 11'], ['12-14', '12 to 14']] as const).map(([band, label]) => (
            <button key={band} type="button" className="btn btn-big" style={{ justifyContent: 'flex-start' }} onClick={() => { setAgeBand(band); setStep(3); }}>
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-quiet" onClick={() => setStep(1)}>Back</button>
      </main>
    );
  }

  return (
    <main className="screen narrow parent">
      {header}
      <div className="col gap-8">
        <h1>Pick the rooms</h1>
        <p className="muted">Topics your kid can choose from. All are on to start.</p>
      </div>
      <div className="section">
        {catalog.rooms.map((r) => (
          <label key={r.id} className="check">
            <input
              type="checkbox"
              checked={rooms.includes(r.id)}
              onChange={(e) => setRooms(e.target.checked ? [...rooms, r.id] : rooms.filter((x) => x !== r.id))}
            />
            <span className="room-icon" style={{ background: r.icon.tint, width: 36, height: 36, borderRadius: 10 }}>
              <Icon path={r.icon.path} size={20} stroke="#234F4B" width={1.6} />
            </span>
            {r.name}
          </label>
        ))}
      </div>
      <button
        type="button"
        className="btn btn-primary btn-big"
        disabled={rooms.length === 0 || !pin || !ageBand}
        onClick={() => {
          if (!pin || !ageBand) return;
          onDone({
            ...defaultSettings(allRoomIds, defaultGames),
            pinHash: pin.hash,
            pinSalt: pin.salt,
            ageBand,
            rooms: allRoomIds.filter((id) => rooms.includes(id)),
          });
        }}
      >
        Finish setup
      </button>
      <button type="button" className="btn btn-quiet" onClick={() => setStep(2)}>Back</button>
      <button type="button" className="btn btn-quiet small" onClick={onGuide}>Read the lockdown guide first</button>
    </main>
  );
}

export function SetupDone({ onStart, onGuide }: { onStart: () => void; onGuide: () => void }) {
  return (
    <main className="screen narrow parent">
      <div className="big-check" aria-hidden="true"><Icon name="check" size={36} /></div>
      <div className="col gap-8">
        <h1>All set</h1>
        <p className="muted">
          Your kid gets 2 sessions a day of up to 3 videos, with a puzzle between videos and no videos from 8:30 pm to 7:00 am.
          Change any of it from the lock button on the home screen.
        </p>
      </div>
      <div className="section">
        <h2>Two things worth doing</h2>
        <ol style={{ margin: 0, paddingLeft: '1.3em', lineHeight: 1.6 }}>
          <li>Add this app to the home screen, so it opens full screen like an app.</li>
          <li>Close the old doors: remove YouTube and other video apps from your kid’s device.</li>
        </ol>
        <button type="button" className="btn" onClick={onGuide}><Icon name="shield" size={18} /> Open the lockdown guide</button>
      </div>
      <button type="button" className="btn btn-primary btn-big" onClick={onStart}>Hand it to your kid</button>
      <YouTubeNotice full />
    </main>
  );
}
