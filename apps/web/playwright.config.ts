import { defineConfig, devices } from '@playwright/test';

// The browser tests build their own copy of the app into dist-e2e and serve it on a port of their
// own, so they never touch dist (the real build) or a preview you have running on port 4173.
const PORT = 4319;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: true,
  // On CI, also write an HTML report (playwright-report/), which CI keeps when a test fails.
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, serviceWorkers: 'block' },
  webServer: {
    // The tests use the sample catalog, whose stand-in player needs no YouTube.
    command: `VITE_SAMPLE_CATALOG=true pnpm exec vite build --outDir dist-e2e && pnpm exec vite preview --outDir dist-e2e --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    // Always build fresh, so the tests never run against an old copy left from an earlier run.
    // If something is already using the port, the run stops with a clear message instead.
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    // A landscape tablet, like an iPad, using Chromium.
    { name: 'tablet', use: { ...devices['Desktop Chrome'], viewport: { width: 1024, height: 768 }, hasTouch: true } },
  ],
});
