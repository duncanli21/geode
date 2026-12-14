import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Draw Along: a follow-along room. Its videos start with a Get ready step that shows what to
// fetch, and have big Pause, Back and Slower buttons below the player.
// The sample catalog's Draw Along room has nine sample draw-alongs; "Draw a sleepy cat" needs a
// pencil, an eraser and paper, and is easy.

// A Thursday daytime, outside the default quiet hours (8:30 pm to 7:00 am).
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
  await page.getByRole('button', { name: '10 to 11' }).click();
  await page.getByRole('button', { name: 'Finish setup' }).click();
  await page.getByRole('button', { name: 'Hand it to your kid' }).click();
}

async function check(page: Page, where: string) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations.map((v) => `${where}: ${v.id} — ${v.help} (${v.nodes.length})`)).toEqual([]);
}

/** Opens Draw Along and starts a session with the sleepy cat. */
async function startCat(page: Page) {
  await page.getByRole('button', { name: /^Draw Along/ }).click();
  await expect(page.getByRole('heading', { name: 'Draw Along' })).toBeVisible();
  await page.getByRole('button', { name: 'Add: Draw a sleepy cat' }).click();
  await page.getByRole('button', { name: /^Start/ }).click();
}

test('Draw Along is on from the start, and Art is not', async ({ page }) => {
  await setUp(page, '1470');
  await expect(page.getByRole('button', { name: /^Draw Along/ })).toBeVisible();
  await expect(page.getByText('Grab a pencil and draw with an artist, one step at a time.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Art\b/ })).toHaveCount(0);
});

test('Get ready shows the supplies; cards tick on and off, and I’m ready works with only some ticked', async ({
  page,
}) => {
  await setUp(page, '2581');
  await startCat(page);

  await expect(page.getByRole('heading', { name: 'Get ready' })).toBeVisible();
  await expect(page.getByTestId('difficulty')).toHaveText('Easy');
  await expect(page.getByText('Clear a space on the table.')).toBeVisible();
  const cards = page.getByRole('list', { name: 'What you need' }).getByRole('button');
  await expect(cards).toHaveText([/Pencil/, /Eraser/, /Paper/]);

  const pencil = page.getByRole('button', { name: 'Pencil' });
  await expect(pencil).toHaveAttribute('aria-pressed', 'false');
  await pencil.click();
  await expect(pencil).toHaveAttribute('aria-pressed', 'true');
  await expect(pencil).toContainText('Got it');
  await pencil.click();
  await expect(pencil).toHaveAttribute('aria-pressed', 'false');
  await expect(pencil).not.toContainText('Got it');
  // The keyboard works too.
  await page.getByRole('button', { name: 'Paper' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Paper' })).toHaveAttribute('aria-pressed', 'true');

  // Only paper is ticked, and that's fine.
  await page.getByRole('button', { name: 'I’m ready' }).click();
  await expect(page.getByText('Video 1 of 1')).toBeVisible();
});

test('the draw-along buttons sit below the player and work with the sample player', async ({ page }) => {
  await setUp(page, '3692');
  await startCat(page);
  await page.getByRole('button', { name: 'I’m ready' }).click();

  const buttons = page.getByRole('group', { name: 'Draw-along buttons' });
  await expect(buttons).toBeVisible();
  // Below the player, never on top of it.
  const frame = await page.locator('.player-frame').boundingBox();
  const row = await buttons.boundingBox();
  expect(row!.y).toBeGreaterThanOrEqual(frame!.y + frame!.height);
  for (const b of await buttons.getByRole('button').all()) {
    const box = await b.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(48);
  }

  const state = page.getByTestId('sample-state');
  await expect(state).toHaveText('Playing · Normal speed');
  await buttons.getByRole('button', { name: 'Pause' }).click();
  await expect(state).toHaveText('Paused · Normal speed');
  await buttons.getByRole('button', { name: 'Play' }).click();
  await expect(state).toHaveText('Playing · Normal speed');

  // The sleepy cat is 10 minutes long, so its middle is 5:00.
  await page.getByRole('button', { name: 'Skip to the middle' }).click();
  await expect(page.getByTestId('sample-position')).toHaveText('At 5:00');
  await buttons.getByRole('button', { name: 'Back 10 seconds' }).click();
  await expect(page.getByTestId('sample-position')).toHaveText('At 4:50');

  const slower = buttons.getByRole('button', { name: 'Slower' });
  await expect(slower).toHaveAttribute('aria-pressed', 'false');
  await slower.click();
  await expect(slower).toHaveAttribute('aria-pressed', 'true');
  await expect(state).toHaveText('Playing · Slower');
  // Keyboard: Tab reaches the buttons, and Enter presses them.
  await slower.focus();
  await page.keyboard.press('Enter');
  await expect(slower).toHaveAttribute('aria-pressed', 'false');

  // After the video, a gentle line about showing the drawing.
  await page.getByRole('button', { name: 'Finish sample' }).click();
  await expect(page.getByRole('heading', { name: 'Session complete' })).toBeVisible();
  await expect(page.getByTestId('show-drawing')).toHaveText(/Show your drawing to someone at home\./);
});

test('other rooms have no Get ready step and no draw-along buttons', async ({ page }) => {
  await setUp(page, '4703');
  await page.getByRole('button', { name: /^Space/ }).click();
  await page.getByRole('button', { name: /^Add:/ }).first().click();
  await page.getByRole('button', { name: /^Start/ }).click();
  await expect(page.getByText('Video 1 of 1')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Get ready' })).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Draw-along buttons' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Finish sample' }).click();
  await expect(page.getByTestId('show-drawing')).toHaveCount(0);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`Get ready and the player with its buttons pass accessibility checks in ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await setUp(page, '5814');
    await page.getByRole('button', { name: /^Draw Along/ }).click();
    // Two videos, so the pause screen after the first one is checked too.
    await page.getByRole('button', { name: 'Add: Draw a sleepy cat' }).click();
    await page.getByRole('button', { name: 'Add: Draw a cartoon owl' }).click();
    await page.getByRole('button', { name: /^Start/ }).click();
    await page.getByRole('button', { name: 'Eraser' }).click();
    await check(page, 'get ready');
    await page.getByRole('button', { name: 'I’m ready' }).click();
    await page.getByRole('button', { name: 'Slower' }).click();
    await page.getByRole('button', { name: 'Pause' }).click();
    await check(page, 'player with draw-along buttons');
    await page.getByRole('button', { name: 'Finish sample' }).click();
    await expect(page.getByTestId('show-drawing')).toBeVisible();
    await check(page, 'pause after a draw-along');
  });
}
