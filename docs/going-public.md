# Going public

Everything in the repository is ready to be public: no secrets or API keys anywhere in its history,
and commits use GitHub's no-reply email. These steps need a computer and the repo owner's account.

1. **Add a license.** Pick one (see the decisions log), then on github.com: Add file → Create new
   file → name it `LICENSE` → "Choose a license template". Or ask Claude to add it.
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
