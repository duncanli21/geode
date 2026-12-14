import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
// Not '@geode/shared': Vite bundles this file but leaves package imports for Node to load, and
// Node can't follow the package's extensionless .ts imports, so these files are imported by path.
import { APP_NAME } from '../../packages/shared/src/constants';
import { shippedCatalog, type CatalogFiles } from '../../packages/shared/src/shipped-catalog';
import { allPalettesCss, DEFAULT_PALETTE_ENTRY } from './src/theme/palettes';
import brand from './src/theme/brand/colors.json';

const catalogDir = fileURLToPath(new URL('../../catalog/', import.meta.url));

const readJson = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;

/**
 * Reads the catalog files. rooms.json always comes from catalog/; channels and videos come from
 * `base` (catalog/ or catalog/samples/). `watch` is told every file read, so a change rebuilds.
 */
function readCatalogFiles(base: string, watch: (file: string) => void): CatalogFiles {
  // Reads every .json file in a folder, in name order.
  const readFolder = (folder: string) =>
    readdirSync(base + folder)
      .filter((f) => f.endsWith('.json'))
      .sort()
      .map((f) => {
        watch(base + folder + f);
        return readJson(base + folder + f);
      });
  watch(catalogDir + 'rooms.json');
  const rooms = readJson(catalogDir + 'rooms.json') as unknown as CatalogFiles['rooms'];
  return { rooms, channels: readFolder('channels/'), videoFiles: readFolder('videos/') };
}

/**
 * Builds the catalog the app ships with, as a module the app imports as 'virtual:geode-catalog'
 * (see src/catalog.ts). What goes in is decided by shippedCatalog in
 * packages/shared/src/shipped-catalog.ts, which has unit tests: only approved videos, with
 * review-only fields taken out, so pending videos and reviewers' notes never reach a tablet. The
 * app still checks each video's decision when it shows it, as a second safety net.
 *
 * In a build it becomes a file of its own, catalog.js (see `build` below). Its export is always
 * called 'catalog', whatever the app code looks like, so the app code of one build still works
 * with the catalog.js of another.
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
      const files = readCatalogFiles(base, (file) => this.addWatchFile(file));
      return `const catalog = ${JSON.stringify(shippedCatalog(files))};\nexport { catalog as default };`;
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
          description:
            'A calm video app for kids aged 10 to 14. Every video is approved by a person, and every session ends.',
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
    // The catalog goes in a file of its own, catalog.js next to index.html, so app code and
    // catalog are downloaded and cached apart: adding a video doesn't make every tablet fetch the
    // app code again, and a code change doesn't make it fetch the catalog again. index.html
    // preloads it together with the app code.
    // - Its name has no hash on purpose: the app code imports it by name, so a hash in the name
    //   would change the app code (and its own hash) with every catalog edit.
    // - Tablets still get each new catalog: the service worker (sw.js) keeps a fingerprint of
    //   every file without a hash and fetches it again when that changes. It is not in assets/
    //   because the service worker takes every file there to have a hash and never refetches it.
    // - minifyInternalExports off keeps its export called 'catalog' (see approvedCatalog).
    build: {
      rollupOptions: {
        output: {
          manualChunks: (id) => (id === '\0virtual:geode-catalog' ? 'catalog' : undefined),
          chunkFileNames: (c) => (c.name === 'catalog' ? 'catalog.js' : 'assets/[name]-[hash].js'),
          minifyInternalExports: false,
        },
      },
    },
    server: { fs: { allow: ['../..'] } },
  };
});
