import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T10:00:00'));
});

async function typePin(page: Page, pin: string) {
  for (const d of pin)
    await page.getByRole('group', { name: /PIN/ }).getByRole('button', { name: d, exact: true }).click();
}

async function setUp(page: Page) {
  await page.goto('/');
  await typePin(page, '2468');
  await expect(page.getByText('Type the same PIN again')).toBeVisible();
  await typePin(page, '2468');
  await page.getByRole('button', { name: '12 to 14' }).click();
  await page.getByRole('button', { name: 'Finish setup' }).click();
  await page.getByRole('button', { name: 'Hand it to your kid' }).click();
}

async function pickColours(page: Page, name: string) {
  await page.getByRole('button', { name: 'Colours' }).click();
  await page.getByRole('button', { name, exact: false }).filter({ hasText: name }).click();
  await page.getByRole('button', { name: 'Close' }).click();
}

async function check(page: Page, where: string) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(r.violations.map((v) => `${where}: ${v.id} — ${v.help} (${v.nodes.length})`)).toEqual([]);
}

const bg = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

for (const colorScheme of ['light', 'dark'] as const) {
  for (const name of ['Geode', 'Calm', 'Ocean', 'Sunset', 'Galaxy']) {
    test(`${name} theme in ${colorScheme} mode passes accessibility checks`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await setUp(page);
      await pickColours(page, name);
      await check(page, 'home');
      await page.getByRole('button', { name: /^Space/ }).click();
      // Two videos, so there's a pause screen between them.
      await page.getByRole('button', { name: /^Add:/ }).first().click();
      await page.getByRole('button', { name: /^Add:/ }).first().click();
      await check(page, 'room');
      await page.getByRole('button', { name: /^Start/ }).click();
      await page.getByRole('button', { name: 'Finish sample' }).click();
      await page.getByRole('button', { name: /^left peg/ }).click();
      await check(page, 'pause');
      await page.getByRole('button', { name: 'End session' }).click();
      await check(page, 'done');
      await page.getByRole('button', { name: 'Done' }).click();
      await page.getByRole('button', { name: 'Colours' }).click();
      await check(page, 'colours picker');
    });
  }
}

test('a kid can pick colours, and they stay after a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await setUp(page);
  // A new tablet starts on the Geode theme.
  expect(await bg(page)).toBe('rgb(237, 230, 218)');
  await pickColours(page, 'Sunset');
  expect(await bg(page)).toBe('rgb(250, 244, 239)');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Pick a room' })).toBeVisible();
  expect(await bg(page)).toBe('rgb(250, 244, 239)');
});

test('a parent can hide the colours button', async ({ page }) => {
  await setUp(page);
  await expect(page.getByRole('button', { name: 'Colours' })).toBeVisible();
  await page.getByRole('button', { name: 'Parent settings' }).click();
  await typePin(page, '2468');
  await page.getByLabel('Let my kid pick the colours').uncheck();
  await page.getByLabel('Colours', { exact: true }).selectOption('galaxy');
  await page.getByRole('button', { name: 'Lock and hand back' }).click();
  await expect(page.getByRole('button', { name: 'Colours' })).toHaveCount(0);
  expect(await bg(page)).not.toBe('rgb(237, 230, 218)');
});
