import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { APP_NAME } from '../../packages/shared/src/defaults';
import { allPalettesCss, DEFAULT_PALETTE_ENTRY } from './src/palettes';
import brand from './src/brand/colors.json';

/**
 * Puts the colours of every theme (from src/palettes.ts) into index.html, in place of the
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
export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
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
