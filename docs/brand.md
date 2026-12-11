# Brand

The Geode logo and launch kit was designed on a Claude design canvas in December 2026.
It has the logo sheet, two square social posts (parents and kids) and a landing page.

## The mark

A cracked-open stone (a geode) with a crystal inside that is also a play button, and a small amber sparkle.

- In the app: `apps/web/src/components/Logo.tsx` (welcome and About screens).
- App icons: `apps/web/public/` (favicon, home-screen icons). They are drawn by
  `apps/web/scripts/make-icons.mjs`. To change them, edit that script and run
  `node apps/web/scripts/make-icons.mjs` from the repo root.
- The rim is dark (#241C2E) on light backgrounds and stone (#EDE6DA) on dark ones.

## Colours

| Name | Hex | Use |
|---|---|---|
| Basalt | #15111A | dark background |
| Amethyst | #6D3FE0 | crystal; icon background is the deeper #5B2FD1 |
| Lilac | #B79CF0 | crystal ring, chips |
| Amber | #FFB340 | sparkle, one highlight |
| Stone | #EDE6DA | rim, light background |

The app itself keeps its own calm colour themes (`apps/web/src/palettes.ts`). The brand colours are
for the logo, icons and anything said about Geode outside the app.

## Type

- Wordmark: Bricolage Grotesque ExtraBold, lowercase "geode".
- Text: Inter.
- Tagline: "Crack open the good stuff."
