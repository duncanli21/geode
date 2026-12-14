import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
// Not '@geode/shared': Vite bundles this file but leaves package imports for Node to load, and
// Node can't follow the package's extensionless .ts imports, so the file is imported by path.
import { APP_NAME } from '../../packages/shared/src/constants';
import { allPalettesCss, DEFAULT_PALETTE_ENTRY } from './src/theme/palettes';
import brand from './src/theme/brand/colors.json';

const catalogDir = fileURLToPath(new URL('../../catalog/', import.meta.url));

// Fields that only matter to the people reviewing videos and channels. The app never shows them,
// so they are left out of what gets sent to tablets.
const REVIEW_ONLY_FIELDS = ['$schema', 'decided_by', 'decided_at', 'reviews', 'review_notes', 'last_reviewed'];

const readJson = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
const withoutReviewFields = (entry: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(entry).filter(([key]) => !REVIEW_ONLY_FIELDS.includes(key)));

/**
 * Builds the catalog the app ships with, as a module the app imports as 'virtual:geode-catalog'
 * (see src/catalog.ts). Only approved videos go in, and review-only fields are taken out, so
 * pending videos and reviewers' notes never reach a tablet. The app still checks each video's
 * decision when it shows it, as a second safety net.
 *
 * useSamples: use catalog/samples (placeholder videos for the browser tests) instead.
 */
function approvedCatalog(useSamples: boolean): Plugin {
  const id = 'virtual:geode-catalog';
  return {
    name: 'geode-approved-catalog',
    resolveId: (source) => (source === id ? '\0' + id : undefined),
    load(source) {
      if (source !== '\0' + id) return;
      const base = useSamples ? `${catalogDir}samples/` : catalogDir;
      // Reads every .json file in a folder, in name order, and rebuilds when one changes.
      const readFolder = (folder: string) =>
        readdirSync(base + folder)
          .filter((f) => f.endsWith('.json'))
          .sort()
          .map((f) => {
            this.addWatchFile(base + folder + f);
            return readJson(base + folder + f);
          });
      this.addWatchFile(catalogDir + 'rooms.json');
      const roomsFile = readJson(catalogDir + 'rooms.json');
      const channels = readFolder('channels/').map(withoutReviewFields);
      const videos = readFolder('videos/')
        .flatMap((f) => f.videos as Record<string, unknown>[])
        .filter((v) => v.decision === 'approved')
        .map(withoutReviewFields);
      const catalog = { rooms: roomsFile.rooms, games: roomsFile.games, channels, videos };
      return `export default ${JSON.stringify(catalog)};`;
    },
  };
}

/**
 * Puts the colours of every theme (from src/theme/palettes.ts) into index.html, in place of the
 * <!-- geode:palettes --> line, together with the theme-color tags phones use for the bar
 * around the page. Being in the page itself, the colours are there before anything is drawn.
 */
function paletteStyles(): Plugin {
  const { light, dark } = DEFAULT_PALETTE_ENTRY;
  const tags = [
    `<meta name="theme-color" content="${light['--bg']}" media="(prefers-color-scheme: light)" />`,
    `<meta name="theme-color" content="${dark['--bg']}" media="(prefers-color-scheme: dark)" />`,
    `<style id="geode-palettes">\n${allPalettesCss()}\n</style>`,
  ].join('\n    ');
  return {
    name: 'geode-palette-styles',
    transformIndexHtml: (html) => html.replace('<!-- geode:palettes -->', tags),
  };
}

// base './' lets the same build run at a domain root (Cloudflare Pages)
// or under /repo-name/ (GitHub Pages).
export default defineConfig(({ mode }) => {
  // VITE_SAMPLE_CATALOG=true (the browser tests, and previews that can't reach YouTube)
  // builds with the placeholder videos in catalog/samples.
  const useSamples = loadEnv(mode, process.cwd(), 'VITE_').VITE_SAMPLE_CATALOG === 'true';
  return {
    base: './',
    plugins: [
      react(),
      approvedCatalog(useSamples),
      paletteStyles(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: APP_NAME,
          short_name: APP_NAME,
          description: 'A calm video app for kids aged 10 to 14. Every video is approved by a person, and every session ends.',
          start_url: '.',
          scope: '.',
          display: 'standalone',
          orientation: 'any',
          background_color: brand.stone,
          theme_color: brand.iconPurple,
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2,mp3,json}'],
          navigateFallback: 'index.html',
        },
      }),
    ],
    server: { fs: { allow: ['../..'] } },
  };
});
