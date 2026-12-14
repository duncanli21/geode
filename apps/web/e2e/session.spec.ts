import { expect, test, type Page } from '@playwright/test';

// Daytime by default, outside the default quiet hours (8:30 pm to 7:00 am).
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T10:00:00'));
});

async function setUp(page: Page, pin: string) {
  await page.goto('/');
  await typePin(page, pin);
  await expect(page.getByText('Type the same PIN again')).toBeVisible();
  await typePin(page, pin);
  await page.getByRole('button', { name: '12 to 14' }).click();
  await page.getByRole('button', { name: 'Finish setup' }).click();
  await page.getByRole('button', { name: 'Hand it to your kid' }).click();
}

/** Reads today's saved session count straight from the device's storage. */
function savedSessionsToday(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const open = indexedDB.open('kids-video');
        open.onsuccess = () => {
          const get = open.result.transaction('kv').objectStore('kv').get('usage');
          get.onsuccess = () => resolve(get.result?.value?.sessions ?? 0);
          get.onerror = () => resolve(-1);
        };
        open.onerror = () => resolve(-1);
      }),
  );
}

async function typePin(page: Page, pin: string) {
  for (const d of pin)
    await page.getByRole('group', { name: /PIN/ }).getByRole('button', { name: d, exact: true }).click();
}

async function solveTowerWithShowMe(page: Page) {
  for (let i = 0; i < 40; i++) {
    if (await page.getByText(/Perfect!|Solved in|New personal best/).isVisible()) return;
    await page.getByRole('button', { name: 'Show me' }).click();
    const msg = await page.locator('.puzzle-msg').innerText();
    const m = /from the (\w+) peg to the (\w+) peg/.exec(msg);
    if (!m) throw new Error(`Unexpected hint: ${msg}`);
    await page.getByRole('button', { name: new RegExp(`^${m[1]} peg`) }).click();
    await page.getByRole('button', { name: new RegExp(`^${m[2]} peg`) }).click();
  }
  throw new Error('Tower not solved');
}

test('a parent sets up the app and a kid finishes a full session', async ({ page }) => {
  await page.goto('/');

  // Setup, step 1: PIN twice.
  await expect(page.getByRole('heading', { name: /Welcome/ })).toBeVisible();
  await typePin(page, '2468');
  await expect(page.getByText('Type the same PIN again')).toBeVisible();
  await typePin(page, '2468');

  // Step 2: age band. Step 3: rooms.
  await page.getByRole('button', { name: '12 to 14' }).click();
  await expect(page.getByRole('heading', { name: 'Pick the rooms' })).toBeVisible();
  await page.getByRole('button', { name: 'Finish setup' }).click();
  await page.getByRole('button', { name: 'Hand it to your kid' }).click();

  // Home.
  await expect(page.getByRole('heading', { name: 'Pick a room' })).toBeVisible();
  await expect(page.getByText('2 sessions left today')).toBeVisible();
  await page.getByRole('button', { name: /^Space/ }).click();

  // Room: pick two videos, total shown before starting.
  await page.getByRole('button', { name: 'Add: What is inside the Sun' }).click();
  await page.getByRole('button', { name: 'Add: A day on every planet' }).click();
  await expect(page.getByTestId('tray')).toHaveText('2 of 3 videos · 35 min');
  await page.getByRole('button', { name: /^Start/ }).click();

  // Player (a sample stands in for YouTube).
  await expect(page.getByText('Video 1 of 2')).toBeVisible();
  await page.getByRole('button', { name: 'Finish sample' }).click();

  // Pause: nothing plays until the kid chooses. Do the puzzle first.
  await expect(page.getByText('That was video 1 of 2.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Watch next' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'End session' })).toBeVisible();
  await solveTowerWithShowMe(page);
  await expect(page.getByText(/Perfect! 7 moves/)).toBeVisible();
  // Only one puzzle per pause: no new puzzle appears.
  await expect(page.getByRole('button', { name: 'Show me' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Watch next' }).click();

  await expect(page.getByText('Video 2 of 2')).toBeVisible();
  await page.getByRole('button', { name: 'Finish sample' }).click();

  // Done.
  await expect(page.getByRole('heading', { name: 'Session complete' })).toBeVisible();
  await expect(page.getByText('Tell someone')).toBeVisible();
  // Space's challenges rotate by day; any one of them is fine.
  await expect(page.getByText(/Sketch the Moon|brightest 'star'|paper rocket/)).toBeVisible();
  await expect(page.getByTestId('sessions-left')).toHaveText('1 session left today.');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('1 session left today')).toBeVisible();

  // Everything survives a reload.
  await expect(page.getByRole('heading', { name: 'Pick a room' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Pick a room' })).toBeVisible();
  await expect(page.getByText('1 session left today', { exact: true })).toBeVisible();

  // Parent settings behind the PIN.
  await page.getByRole('button', { name: 'Parent settings' }).click();
  await typePin(page, '1111');
  await expect(page.getByText('That PIN didn’t match. Try again.')).toBeVisible();
  await typePin(page, '2468');
  await expect(page.getByRole('heading', { name: 'Parent settings' })).toBeVisible();
  await page.getByLabel('Fewer sessions').click();
  await page.getByRole('button', { name: 'Lock and hand back' }).click();

  // Sessions per day is now 1, and one was used: out of sessions.
  await expect(page.getByRole('heading', { name: 'No more videos today' })).toBeVisible();
});

test('the room never lets a kid pick more than the limit', async ({ page }) => {
  await setUp(page, '1357');
  await page.getByRole('button', { name: /^Animals/ }).click();
  for (const t of ['How octopuses change color', 'Why cats land on their feet', 'How whales talk across oceans']) {
    await page.getByRole('button', { name: `Add: ${t}` }).click();
  }
  await page.getByRole('button', { name: 'Add: The secret life of ant colonies' }).click();
  await expect(page.getByText('Your session is full.')).toBeVisible();
  await expect(page.getByTestId('tray')).toHaveText('3 of 3 videos · 39 min');
});

test('quiet hours keep videos resting', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T21:15:00'));
  await setUp(page, '9753');
  await expect(page.getByRole('heading', { name: 'Quiet time' })).toBeVisible();
  await expect(page.getByText('Videos come back at 7:00 am.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Space/ })).toHaveCount(0);
});

test('closing the app on the done screen still counts the session once', async ({ page }) => {
  await setUp(page, '8642');
  await page.getByRole('button', { name: /^History/ }).click();
  await page.getByRole('button', { name: /^Add:/ }).first().click();
  await page.getByRole('button', { name: /^Start/ }).click();
  await page.getByRole('button', { name: 'Finish sample' }).click();
  await expect(page.getByRole('heading', { name: 'Session complete' })).toBeVisible();
  // Once the end-of-session save has landed, close the app without tapping Done.
  await expect.poll(() => savedSessionsToday(page)).toBe(1);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Pick a room' })).toBeVisible();
  await expect(page.getByText('1 session left today', { exact: true })).toBeVisible();
});

test("setup starts with 12 rooms on and won't let a parent pick a thirteenth", async ({ page }) => {
  await page.goto('/');
  await typePin(page, '1357');
  await expect(page.getByText('Type the same PIN again')).toBeVisible();
  await typePin(page, '1357');
  await page.getByRole('button', { name: '10 to 11' }).click();
  await expect(page.getByText('12 of 12 on.')).toBeVisible();
  // Draw Along is in the starting set; Art (about artists and paintings) starts off.
  await expect(page.getByRole('checkbox', { name: /Draw Along/ })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: /^Art\b/ })).not.toBeChecked();
  const music = page.getByRole('checkbox', { name: /Music/ });
  await expect(music).not.toBeChecked();
  await expect(music).toBeDisabled();
  // Turning one off frees a slot.
  await page.getByRole('checkbox', { name: /Life Skills/ }).uncheck();
  await expect(music).toBeEnabled();
});

test('watched videos move to the end of the room, show on the Watched shelf, and parents can clear them', async ({
  page,
}) => {
  await setUp(page, '2580');
  // Nothing watched yet: no Watched shelf.
  await expect(page.getByRole('button', { name: /^Watched/ })).toHaveCount(0);

  await page.getByRole('button', { name: /^Space/ }).click();
  const first = (await page.locator('.video-title').first().innerText()).trim();
  await page.getByRole('button', { name: `Add: ${first}` }).click();
  await page.getByRole('button', { name: /^Start/ }).click();
  await page.getByRole('button', { name: 'Finish sample' }).click();
  await page.getByRole('button', { name: 'Done' }).click();

  // Back in the room, the watched video is last and marked.
  await page.getByRole('button', { name: /^Space/ }).click();
  await expect(page.locator('.video-title').last()).toHaveText(first);
  await expect(page.locator('.video-card').last().getByText('Watched')).toBeVisible();
  await expect(page.locator('.video-card').first().getByText('Watched')).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to rooms' }).click();

  // The Watched shelf lists it, and it can be picked again.
  await page.getByRole('button', { name: /^Watched/ }).click();
  await expect(page.locator('.video-title')).toHaveText([first]);
  await expect(page.getByRole('button', { name: `Add: ${first}` })).toBeVisible();
  await page.getByRole('button', { name: 'Back to rooms' }).click();

  // Parents see it, and can clear it after confirming.
  await page.getByRole('button', { name: 'Parent settings' }).click();
  await typePin(page, '2580');
  const history = page.locator('.history-list li');
  await expect(history).toHaveCount(1);
  await expect(history.first()).toContainText(first);
  await expect(history.first()).toContainText('Space');
  await page.getByRole('button', { name: 'Clear history' }).click();
  await page.getByRole('button', { name: 'Yes, clear' }).click();
  await expect(page.getByText('Nothing watched yet.')).toBeVisible();
  await page.getByRole('button', { name: 'Lock and hand back' }).click();
  await expect(page.getByRole('button', { name: /^Watched/ })).toHaveCount(0);
});

/** Writes one value straight into the device's storage, as a crash or an old version might have left it. */
function store(page: Page, key: string, value: unknown): Promise<void> {
  return page.evaluate(
    ([k, v]) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('kids-video');
        open.onsuccess = () => {
          const tx = open.result.transaction('kv', 'readwrite');
          tx.objectStore('kv').put({ key: k, value: v });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
        open.onerror = () => reject(open.error);
      }),
    [key, value] as const,
  );
}

/** Reads the saved session straight from the device's storage. */
function savedSession(page: Page): Promise<unknown> {
  return page.evaluate(
    () =>
      new Promise<unknown>((resolve) => {
        const open = indexedDB.open('kids-video');
        open.onsuccess = () => {
          const get = open.result.transaction('kv').objectStore('kv').get('session');
          get.onsuccess = () => resolve(get.result?.value);
          get.onerror = () => resolve(null);
        };
        open.onerror = () => resolve(null);
      }),
  );
}

test("a session in progress and the day's count survive a reload", async ({ page }) => {
  await setUp(page, '1470');
  await page.getByRole('button', { name: /^Space/ }).click();
  await page.getByRole('button', { name: 'Add: What is inside the Sun' }).click();
  await page.getByRole('button', { name: 'Add: A day on every planet' }).click();
  await page.getByRole('button', { name: /^Start/ }).click();
  await page.getByRole('button', { name: 'Finish sample' }).click();
  await expect(page.getByText('That was video 1 of 2.')).toBeVisible();
  await solveTowerWithShowMe(page);

  // Once the save has landed, closing the app mid-session comes back to the same pause, with
  // this pause's puzzle used up.
  await expect.poll(() => savedSession(page)).toMatchObject({ index: 0, phase: 'paused', puzzleUsedThisPause: true });
  await page.reload();
  await expect(page.getByText('That was video 1 of 2.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show me' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Watch next' }).click();
  await expect(page.getByText('Video 2 of 2')).toBeVisible();
  await expect.poll(() => savedSession(page)).toMatchObject({ index: 1, phase: 'playing' });
  await page.reload();
  await expect(page.getByText('Video 2 of 2')).toBeVisible();
  await page.getByRole('button', { name: 'Finish sample' }).click();
  await expect(page.getByTestId('sessions-left')).toHaveText('1 session left today.');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect.poll(() => savedSession(page)).toBeUndefined();
  await page.reload();
  await expect(page.getByText('1 session left today', { exact: true })).toBeVisible();
  expect(await savedSessionsToday(page)).toBe(1);
});

test('a broken count for today never hands back a fresh day, and a parent can give sessions back', async ({ page }) => {
  await setUp(page, '3690');
  await expect(page.getByText('2 sessions left today')).toBeVisible();
  await store(page, 'usage', { day: '2026-12-10', sessions: 'garbled' });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'No more videos today' })).toBeVisible();

  await page.getByRole('button', { name: 'Parent settings' }).click();
  await typePin(page, '3690');
  await page.getByRole('button', { name: /Give one back/ }).click();
  await page.getByRole('button', { name: 'Lock and hand back' }).click();
  await expect(page.getByText('1 session left today', { exact: true })).toBeVisible();
});
