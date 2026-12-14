# Brand

The Geode logo and launch kit was designed on a Claude design canvas in December 2026.
The launch kit (the logo sheet, two square social posts for parents and kids, and a landing page)
lives on that canvas, not in this repo. This repo holds only what the app and the README use.

## The mark

A cracked-open stone (a geode) with a crystal inside that is also a play button, and a small amber sparkle.

- The shapes are written down once, in `apps/web/src/theme/brand/mark.json`. The app and the scripts
  below all draw from that file.
- In the app: `apps/web/src/components/Logo.tsx` (welcome and About screens).
- The rim is dark (#241C2E) on light backgrounds and stone (#EDE6DA) on dark ones.
- Small-size mark: one colour, the stone shape with a plain play button cut out. Use it where the
  mark is drawn smaller than about 40 pixels, where the crystal blurs into a ring.
- App icons: `apps/web/public/`, drawn by `apps/web/scripts/make-icons.mjs`. The browser tab icon
  (`favicon.svg`) uses the small-size mark; the home-screen icons use the full mark.
- README banner: `docs/assets/readme-banner-dark.png`, drawn by
  `apps/web/scripts/make-readme-banner.mjs`. It is one image on a dark background, so it shows the
  same everywhere, including the GitHub phone app. It has only the wordmark and the tagline, large
  and centred, so both can be read on a phone.

The icons and the banner are drawn by these scripts and committed; never edit them by hand.
Redraw them whenever you change the mark (`mark.json`), the brand colours (`colors.json`),
`mark.mjs` or either script. Run from the repo root:

```
pnpm make-icons    # the five app icons
pnpm make-banner   # the README banner
```

Each script also updates `apps/web/scripts/drawn-from.json`, a record of what the images were
drawn from (hashes of the mark, the colours and the script) and of the images it wrote. Commit it
with the images. `pnpm check-icons`, part of `pnpm check` and CI, compares that record with the
files as they are now and fails, saying which command to run, if a source changed without the
images being redrawn or an image was changed by hand. It needs no browser, because a screenshot
taken by a different browser build or machine can differ by a few pixels.

## Colours

These are written down once, in `apps/web/src/theme/brand/colors.json`. The icon and banner scripts,
the app's install settings (`apps/web/vite.config.ts`) and the logo's rim in the app all read
that file, so change a colour there and run the two commands above (`pnpm check` fails until you do).

| Name | Hex | Use |
|---|---|---|
| Basalt | #15111A | dark background |
| Amethyst | #6D3FE0 | crystal; icon background is the deeper #5B2FD1 |
| Lilac | #B79CF0 | crystal ring, chips |
| Amber | #FFB340 | sparkle, one highlight |
| Stone | #EDE6DA | rim, light background |

Three more colours are used only inside the mark: the dark hollow (#24163F) and the light and
mid facets of the crystal (#D9C7FF and #9B74F7).

In the app, the **Geode** colour theme uses these colours and is the default. Every theme's
colours, Geode's included, are written down once in `apps/web/src/theme/palettes.ts`:
stone and amethyst in light mode, basalt and lilac in dark mode, amber only for small highlights.
Calm, Ocean, Sunset and Galaxy are still there to pick. Tablets set up before Geode existed that
were on Calm (the old default) move to Geode once; any other pick is kept.

## Wordmark

"ge", the mark in place of the "o", then "de", in Bricolage Grotesque ExtraBold, lowercase.
Letter-spacing is -0.04em. The mark is 0.56 of the type size and sits slightly below the baseline
(vertical-align -0.035em). Letters are stone (#EDE6DA) on dark backgrounds, #241C2E on light ones
and white on amethyst. At small sizes use the small-size mark. The README banner uses this wordmark.

## Type

- Wordmark: Bricolage Grotesque ExtraBold, lowercase "geode" (see above).
- Headings in the app: Bricolage Grotesque, Bold (700) for the page heading and SemiBold (600) for
  smaller headings. ExtraBold is kept for the wordmark.
- Text: Inter.
- Tagline: "Crack open the good stuff."
