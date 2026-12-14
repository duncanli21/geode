import { expect, test, type Page } from '@playwright/test';

// The other tests block the service worker; this one needs it, to start the app with no network.
test.use({ serviceWorkers: 'allow' });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T10:00:00'));
});

async function typePin(page: Page, pin: string) {
  for (const d of pin)
    await page.getByRole('group', { name: /PIN/ }).getByRole('button', { name: d, exact: true }).click();
}

test('the app starts with no network once it has been opened, catalog included', async ({ page, context }) => {
  await page.goto('/');
  await typePin(page, '2468');
  await expect(page.getByText('Type the same PIN again')).toBeVisible();
  await typePin(page, '2468');
  await page.getByRole('button', { name: '12 to 14' }).click();
  await page.getByRole('button', { name: 'Finish setup' }).click();
  await page.getByRole('button', { name: 'Hand it to your kid' }).click();
  await expect(page.getByRole('heading', { name: 'Pick a room' })).toBeVisible();

  // Wait until the service worker has saved the app and looks after this page.
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  const catalogFile = page.waitForResponse((r) => new URL(r.url()).pathname.endsWith('/catalog.js'));
  await page.reload();
  expect((await catalogFile).fromServiceWorker()).toBe(true);
  await expect(page.getByRole('heading', { name: 'Pick a room' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Space/ })).toBeVisible();
});
