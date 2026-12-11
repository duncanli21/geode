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
- README banner: `docs/assets/readme-banner-dark.png` (one image on a dark background, so it
  shows the same everywhere, including the GitHub phone app), drawn by
  `apps/web/scripts/make-readme-banner.mjs` (run `node apps/web/scripts/make-readme-banner.mjs`).
  Both scripts share the mark in `apps/web/scripts/mark.mjs`.

## Colours

| Name | Hex | Use |
|---|---|---|
| Basalt | #15111A | dark background |
| Amethyst | #6D3FE0 | crystal; icon background is the deeper #5B2FD1 |
| Lilac | #B79CF0 | crystal ring, chips |
| Amber | #FFB340 | sparkle, one highlight |
| Stone | #EDE6DA | rim, light background |

In the app, the **Geode** colour theme uses these colours and is the default (`apps/web/src/palettes.ts`):
stone and amethyst in light mode, basalt and lilac in dark mode, amber only for small highlights.
Calm, Ocean, Sunset and Galaxy are still there to pick. Tablets set up before Geode existed that
were on Calm (the old default) move to Geode once; any other pick is kept.

## Wordmark

"ge", the mark in place of the "o", then "de", in Bricolage Grotesque ExtraBold, lowercase.
The mark is 0.56 of the type size and sits slightly below the baseline. Letters are stone (#EDE6DA)
on dark backgrounds, #241C2E on light ones and white on amethyst. At small sizes use the one-colour
mark: the stone shape with a plain play button cut out. The README banner uses this wordmark.

## Type

- Wordmark: Bricolage Grotesque ExtraBold, lowercase "geode" (see above).
- Text: Inter.
- Tagline: "Crack open the good stuff."
