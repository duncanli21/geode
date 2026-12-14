import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Long videos: parts, picking up where you left off, and the parent's long watch.
// The sample catalog's Animals room has "Planet of the seas", a 45-minute sample in three parts.

// A Thursday daytime by default, outside the default quiet hours (8:30 pm to 7:00 am).
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T10:00:00'));
});

async function typePin(page: Page, pin: string) {
  for (const d of pin)
    await page.getByRole('group', { name: /PIN/ }).getByRole('button', { name: d, exact: true }).click();
}

async function setUp(page: Page, pin: string) {
  await page.goto('/');
  await typePin(page, pin);
  await expect(page.getByText('Type the same PIN again')).toBeVisible();
  await typePin(page, pin);
  await page.getByRole('button', { name: '12 to 14' }).click();
  await page.getByRole('button', { name: 'Finish setup' }).click();
  await page.getByRole('button', { name: 'Hand it to your kid' }).click();
}

/** Reads one saved value straight from the device's storage. */
function stored(page: Page, key: string): Promise<unknown> {
  return page.evaluate(
    (k) =>
      new Promise<unknown>((resolve) => {
        const open = indexedDB.open('kids-video');
        open.onsuccess = () => {
          const get = open.result.transaction('kv').objectStore('kv').get(k);
          get.onsuccess = () => resolve(get.result?.value);
          get.onerror = () => resolve(undefined);
        };
        open.onerror = () => resolve(undefined);
      }),
    key,
  );
}

async function checkA11y(page: Page, where: string) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations.map((v) => `${where}: ${v.id} — ${v.help} (${v.nodes.length})`)).toEqual([]);
}

const card = (page: Page, title: string) =>
  page.locator('.video-card', { has: page.getByText(title, { exact: true }) });

test('each part of a long video is its own card, plays only its section, and is remembered on its own', async ({
  page,
}) => {
  await setUp(page, '2580');
  await page.getByRole('button', { name: /^Animals/ }).click();

  // Three cards, one per part, each with a part badge and the part's length.
  for (const n of [1, 2, 3]) {
    const c = card(page, `Planet of the seas, part ${n} of 3`);
    await expect(c).toHaveCount(1);
    await expect(c.locator('.part-tag')).toHaveText(`Part ${n} of 3`);
    await expect(c.getByText('15 min')).toBeVisible();
  }
  await expect(card(page, 'Planet of the seas, part 2 of 3').getByText('Coral reefs')).toBeVisible();
  await checkA11y(page, 'room with parts');

  // Pick part 2 only. Its length is the part's, not the whole video's.
  await page.getByRole('button', { name: 'Add: Planet of the seas, part 2 of 3' }).click();
  await expect(page.getByTestId('tray')).toHaveText('1 of 3 videos · 15 min');
  await page.getByRole('button', { name: /^Start/ }).click();

  // The stand-in player plays only the part's own section.
  await expect(page.getByText('Video 1 of 1 · Coral reefs')).toBeVisible();
  await expect(page.getByTestId('sample-range')).toHaveText('Part 2 of 3: plays from 15:00 to 30:00');
  await page.getByRole('button', { name: 'Finish sample' }).click();

  // The session ends. Nothing moves on to part 3 by itself.
  await expect(page.getByRole('heading', { name: 'Session complete' })).toBeVisible();
  await expect
    .poll(() => stored(page, 'history'))
    .toEqual([expect.objectContaining({ id: 'yt:SAMPLE-animals-seas#2' })]);
  await page.getByRole('button', { name: 'Done' }).click();

  // Back in the room, only part 2 is marked and moved to the end; parts 1 and 3 are still new.
  await page.getByRole('button', { name: /^Animals/ }).click();
  await expect(page.locator('.video-title').last()).toHaveText('Planet of the seas, part 2 of 3');
  await expect(card(page, 'Planet of the seas, part 2 of 3').getByText('Watched')).toBeVisible();
  await expect(card(page, 'Planet of the seas, part 1 of 3').getByText('Watched')).toHaveCount(0);
  await expect(card(page, 'Planet of the seas, part 3 of 3').getByText('Watched')).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to rooms' }).click();

  // The Watched shelf offers the next part first, then the part already watched.
  await page.getByRole('button', { name: /^Watched/ }).click();
  await expect(page.locator('.video-title')).toHaveText([
    'Planet of the seas, part 3 of 3',
    'Planet of the seas, part 2 of 3',
  ]);
  await page.getByRole('button', { name: 'Back to rooms' }).click();

  // Parents see the part in the history.
  await page.getByRole('button', { name: 'Parent settings' }).click();
  await typePin(page, '2580');
  await expect(page.locator('.history-list li').first()).toContainText('Planet of the seas, part 2 of 3');
});

test('a video stopped partway carries on from there, with Start over, and Clear history forgets the place', async ({
  page,
}) => {
  await setUp(page, '1470');
  const octopus = 'How octopuses change color';
  const cats = 'Why cats land on their feet';

  // Session 1: stop the octopus video halfway (6:30 of 13:00).
  await page.getByRole('button', { name: /^Animals/ }).click();
  await page.getByRole('button', { name: `Add: ${octopus}` }).click();
  await page.getByRole('button', { name: /^Start/ }).click();
  await expect(page.getByTestId('sample-position')).toHaveText('At 0:00');
  await expect(page.getByRole('button', { name: 'Start over' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Skip to the middle' }).click();
  await page.getByRole('button', { name: 'Stop video' }).click();
  await expect(page.getByRole('heading', { name: 'Session complete' })).toBeVisible();
  await expect
    .poll(() => stored(page, 'resume'))
    .toEqual({ 'yt:SAMPLE-animals-1': expect.objectContaining({ s: 390 }) });
  await page.getByRole('button', { name: 'Done' }).click();

  // Session 2: it carries on from 6:30, and Start over goes back to the top.
  await page.getByRole('button', { name: /^Animals/ }).click();
  await page.getByRole('button', { name: `Add: ${octopus}` }).click();
  await page.getByRole('button', { name: `Add: ${cats}` }).click();
  await page.getByRole('button', { name: /^Start/ }).click();
  await expect(page.getByText('Carrying on from 6:30')).toBeVisible();
  await expect(page.getByTestId('sample-position')).toHaveText('At 6:30');
  await checkA11y(page, 'player carrying on');
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.getByTestId('sample-position')).toHaveText('At 0:00');
  await expect(page.getByText(/Carrying on from/)).toHaveCount(0);
  await expect.poll(() => stored(page, 'resume')).toEqual({});

  // Watching to the end leaves nothing to carry on from.
  await page.getByRole('button', { name: 'Finish sample' }).click();
  await expect.poll(() => stored(page, 'resume')).toEqual({});
  await page.getByRole('button', { name: 'Watch next' }).click();

  // Stopping the cats video halfway remembers it, until a parent clears the history.
  await page.getByRole('button', { name: 'Skip to the middle' }).click();
  await page.getByRole('button', { name: 'Stop video' }).click();
  await expect
    .poll(() => stored(page, 'resume'))
    .toEqual({ 'yt:SAMPLE-animals-3': expect.objectContaining({ s: 270 }) });
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Parent settings' }).click();
  await typePin(page, '1470');
  await page.getByRole('button', { name: 'Clear history' }).click();
  await page.getByRole('button', { name: 'Yes, clear' }).click();
  await expect(page.getByText('Nothing watched yet.')).toBeVisible();
  await expect.poll(() => stored(page, 'resume')).toEqual({});
});

test("a parent's weekend long watch lets the first session of a Saturday run up to 90 minutes, and only the first", async ({
  page,
}) => {
  // Saturday 12 December 2026.
  await page.clock.setFixedTime(new Date('2026-12-12T10:00:00'));
  await setUp(page, '3690');

  // Off by default: no long watch in the room.
  await page.getByRole('button', { name: /^Animals/ }).click();
  await expect(page.getByTestId('long-watch')).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to rooms' }).click();

  await page.getByRole('button', { name: 'Parent settings' }).click();
  await typePin(page, '3690');
  await expect(page.getByLabel('Long watch')).toHaveValue('off');
  await page.getByLabel('Long watch').selectOption('weekends');
  await page.getByRole('button', { name: 'Lock and hand back' }).click();

  // The tray says this session is a long watch, with an icon and words.
  await page.getByRole('button', { name: /^Animals/ }).click();
  await expect(page.getByTestId('long-watch')).toHaveText('Long watch: up to 90 min');
  await expect(page.getByTestId('long-watch').locator('svg')).toHaveCount(1);
  await checkA11y(page, 'room with a long watch');
  // 54 minutes: more than the parent's 45, within the long watch.
  await page.getByRole('button', { name: 'Add: The secret life of ant colonies' }).click();
  await page.getByRole('button', { name: 'Add: How whales talk across oceans' }).click();
  await page.getByRole('button', { name: 'Add: Planet of the seas, part 1 of 3' }).click();
  await expect(page.getByTestId('tray')).toHaveText('3 of 3 videos · 54 min');
  await page.getByRole('button', { name: /^Start/ }).click();

  // 50 minutes in, past the usual 45, the kid can still choose to watch the next one.
  await page.getByRole('button', { name: 'Finish sample' }).click();
  await page.clock.setFixedTime(new Date('2026-12-12T10:50:00'));
  await page.getByRole('button', { name: 'Watch next' }).click();
  await expect(page.getByText('Video 2 of 3')).toBeVisible();
  await page.getByRole('button', { name: 'Stop video' }).click();
  await page.getByRole('button', { name: 'End session' }).click();
  await page.getByRole('button', { name: 'Done' }).click();

  // The second session of the day is an ordinary one again.
  await page.getByRole('button', { name: /^Animals/ }).click();
  await expect(page.getByTestId('long-watch')).toHaveCount(0);
  await page.getByRole('button', { name: 'Add: The secret life of ant colonies' }).click();
  await page.getByRole('button', { name: 'Add: Planet of the seas, part 2 of 3' }).click();
  await page.getByRole('button', { name: 'Add: Why cats land on their feet' }).click();
  await expect(page.getByText('That would make the session too long.')).toBeVisible();
});
