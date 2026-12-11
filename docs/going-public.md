# Going public

Everything in the repository is ready to be public: no secrets or API keys anywhere in its history,
and commits use GitHub's no-reply email. These steps need a computer and the repo owner's account.

Licenses are in place: AGPL-3.0-or-later for the code (`LICENSE`) and CC BY 4.0 for the catalog
(`catalog/LICENSE`).

1. **Check the source link.** If you rename the repo, update `SOURCE_URL` in
   `packages/shared/src/defaults.ts` (the About screen links to it).
2. **Make the repo public.** Settings → General → Danger Zone → Change visibility → Public.
3. **Turn on private security reports.** Settings → Security → Advisories →
   "Private vulnerability reporting" → Enable. SECURITY.md points people there.
4. **Turn on GitHub Pages.** Settings → Pages → Source: "GitHub Actions". Then Settings → Secrets
   and variables → Actions → Variables → New variable `DEPLOY_TO_PAGES` with value `true`.
   The next push to main publishes the app at `https://<owner>.github.io/<repo>/`.
5. **Protect main (optional, once others contribute).** Settings → Branches → Add rule for `main`:
   require the CI check to pass before merging.
6. **Add the YouTube key as a CI secret (for the future review pipeline).** Settings → Secrets and
   variables → Actions → New repository secret `YOUTUBE_API_KEY`. Use a new key, since the current
   one was shared in a chat.

Dependabot will start opening weekly pull requests for dependency updates; CI checks each one.
