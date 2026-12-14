import { APP_NAME } from '@geode/shared';
import { Icon } from '../components/Icon';

/** Plain-language steps. Menu names can differ a little between device and system versions. */
export function LockdownGuide({ onBack }: { onBack: () => void }) {
  return (
    <main className="screen narrow parent guide">
      <button type="button" className="btn btn-quiet" style={{ alignSelf: 'flex-start' }} onClick={onBack}>
        <Icon name="back" size={18} /> Back
      </button>
      <div className="col gap-8">
        <h1>Lockdown guide</h1>
        <p className="muted">
          This app works best when it’s the only video app on your kid’s device. These steps take about 10 minutes. Menu
          names can be slightly different on your device.
        </p>
      </div>

      <section className="section">
        <h2>iPad or iPhone</h2>
        <h3>1. Put {APP_NAME} on the home screen</h3>
        <ol>
          <li>
            Open this page in <strong>Safari</strong>.
          </li>
          <li>
            Tap the <strong>Share</strong> button (a square with an arrow).
          </li>
          <li>
            Tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.
          </li>
          <li>From now on, open it from the home screen icon. It opens full screen.</li>
        </ol>

        <h3>2. Remove YouTube and other video apps</h3>
        <ol>
          <li>Press and hold the YouTube app icon.</li>
          <li>
            Tap <strong>Remove App</strong>, then <strong>Delete App</strong>.
          </li>
          <li>Do the same for Roblox, TikTok or any app you want gone.</li>
        </ol>

        <h3>3. Stop new apps from coming back</h3>
        <ol>
          <li>
            Open <strong>Settings</strong> → <strong>Screen Time</strong>. Turn it on and set a Screen Time passcode
            different from your kid’s.
          </li>
          <li>
            Tap <strong>Content &amp; Privacy Restrictions</strong> and turn it on.
          </li>
          <li>
            Tap <strong>App Store Purchases</strong> (or <strong>iTunes &amp; App Store Purchases</strong>) and set{' '}
            <strong>Installing Apps</strong> to <strong>Don’t Allow</strong>.
          </li>
        </ol>
        <p className="muted small">
          You can also limit websites under Content Restrictions → Web Content. Blocking youtube.com can stop videos
          playing in this app too, because the videos come from YouTube. If you try it, play a video here afterward to
          check.
        </p>

        <h3>4. Optional: lock the iPad to this app (Guided Access)</h3>
        <ol>
          <li>
            Open <strong>Settings</strong> → <strong>Accessibility</strong> → <strong>Guided Access</strong> and turn it
            on.
          </li>
          <li>
            Tap <strong>Passcode Settings</strong> and set a passcode.
          </li>
          <li>
            Open {APP_NAME}, then quickly press the top (or side) button three times. Tap <strong>Start</strong>.
          </li>
          <li>To leave, press the button three times again and type your passcode.</li>
        </ol>
      </section>

      <section className="section">
        <h2>Android tablet or phone</h2>
        <h3>1. Put {APP_NAME} on the home screen</h3>
        <ol>
          <li>
            Open this page in <strong>Chrome</strong>.
          </li>
          <li>
            Tap the <strong>⋮</strong> menu at the top right.
          </li>
          <li>
            Tap <strong>Add to Home screen</strong> or <strong>Install app</strong>, then confirm.
          </li>
        </ol>

        <h3>2. Use Google Family Link</h3>
        <ol>
          <li>
            On your own phone, install the <strong>Google Family Link</strong> app and follow its steps to link your
            kid’s device.
          </li>
          <li>
            In Family Link, open your kid’s profile → <strong>Controls</strong> → <strong>App limits</strong>, and block
            YouTube, Roblox and other apps you want gone.
          </li>
          <li>
            Under <strong>Google Play</strong>, require your approval for new downloads.
          </li>
        </ol>

        <h3>3. Optional: pin this app to the screen</h3>
        <ol>
          <li>
            Open <strong>Settings</strong> → <strong>Security</strong> (sometimes{' '}
            <strong>Security &amp; privacy</strong> → <strong>More settings</strong>) → <strong>App pinning</strong>,
            and turn it on. Choose to ask for the PIN before unpinning.
          </li>
          <li>
            Open {APP_NAME}, then open the recent apps view, tap the app’s icon at the top of its window, and tap{' '}
            <strong>Pin</strong>.
          </li>
        </ol>
      </section>

      <section className="section">
        <h2>Good to know</h2>
        <ul>
          <li>
            Settings, scores and the PIN are stored only in this browser on this device. Clearing the browser’s website
            data erases them, and setup starts again.
          </li>
          <li>Each device is set up on its own for now. A family code to copy settings between devices is planned.</li>
          <li>Expect some pushback in the first week or two. That’s normal; keep the routine steady.</li>
        </ul>
      </section>

      <button type="button" className="btn btn-big" onClick={onBack}>
        Back
      </button>
    </main>
  );
}
