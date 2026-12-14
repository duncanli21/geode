import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T10:00:00'));
});

async function check(page: Page, where: string) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  const summary = results.violations.map((v) => `${where}: ${v.id} — ${v.help} (${v.nodes.length})`);
  expect(summary).toEqual([]);
}

async function typePin(page: Page, pin: string) {
  for (const d of pin)
    await page.getByRole('group', { name: /PIN/ }).getByRole('button', { name: d, exact: true }).click();
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme });

    test('kid and parent screens pass automated accessibility checks', async ({ page }) => {
      await page.goto('/');
      await check(page, 'setup');
      await typePin(page, '2468');
      await expect(page.getByText('Type the same PIN again')).toBeVisible();
      await typePin(page, '2468');
      await page.getByRole('button', { name: '10 to 11' }).click();
      await check(page, 'setup rooms');
      await page.getByRole('button', { name: 'Finish setup' }).click();
      await page.getByRole('button', { name: 'Hand it to your kid' }).click();
      await check(page, 'home');
      await page.getByRole('button', { name: /^History/ }).click();
      await page.getByRole('button', { name: /^Add:/ }).first().click();
      await page.getByRole('button', { name: /^Add:/ }).first().click();
      await check(page, 'room');
      await page.getByRole('button', { name: /^Start/ }).click();
      await check(page, 'player');
      await page.getByRole('button', { name: 'Finish sample' }).click();
      await check(page, 'pause');
      await page.getByRole('button', { name: 'End session' }).click();
      await check(page, 'done');
      await page.getByRole('button', { name: 'Done' }).click();
      await page.getByRole('button', { name: 'Parent settings' }).click();
      await typePin(page, '2468');
      await check(page, 'settings');
      await page.getByRole('button', { name: /Lockdown guide/ }).click();
      await check(page, 'guide');
    });
  });
}

test('a parent can force dark mode, and it stays after a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await typePin(page, '2468');
  await expect(page.getByText('Type the same PIN again')).toBeVisible();
  await typePin(page, '2468');
  await page.getByRole('button', { name: '12 to 14' }).click();
  await page.getByRole('button', { name: 'Finish setup' }).click();
  await page.getByRole('button', { name: 'Hand it to your kid' }).click();
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(await bg()).toBe('rgb(237, 230, 218)');
  await page.getByRole('button', { name: 'Parent settings' }).click();
  await typePin(page, '2468');
  await page.getByLabel('Light or dark').selectOption('dark');
  expect(await bg()).toBe('rgb(21, 17, 26)');
  await page.reload();
  // Reloading goes back to the kid's home screen, still dark.
  await expect(page.getByRole('heading', { name: 'Pick a room' })).toBeVisible();
  expect(await bg()).toBe('rgb(21, 17, 26)');
  await check(page, 'home forced dark');
});

test('every button is at least 44 px', async ({ page }) => {
  await page.goto('/');
  const small = await page.$$eval(
    'button',
    (els) =>
      els.map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && (r.width < 44 || r.height < 44)).length,
  );
  expect(small).toBe(0);
});
