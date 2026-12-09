# Deploy the landing page → markdusk.dravec.org

The site is a single static `index.html` plus images — no build step. Host:
**Cloudflare Pages** (the domain you picked).

## One-time

```bash
npm i -g wrangler
wrangler login          # opens a browser — only you can do this (auth)
```

## Deploy

```bash
cd ~/my-git/markdusk
wrangler pages deploy site --project-name markdusk --commit-dirty=true
```

First run creates the `markdusk` Pages project and gives you a
`*.pages.dev` URL. Re-run the same command to ship updates.

## Custom domain markdusk.dravec.org

`dravec.org` must be a zone in this Cloudflare account. Then either:

- **Dashboard:** Pages → `markdusk` → Custom domains → Set up a custom domain →
  `markdusk.dravec.org`. Cloudflare adds the CNAME automatically since the zone
  is in-account.
- **CLI (DNS only):**
  ```bash
  # CNAME markdusk.dravec.org → markdusk.pages.dev (proxied)
  wrangler pages deployment list --project-name markdusk   # confirm the project
  ```
  then add the custom domain in the dashboard step above — `wrangler` has no
  stable `pages domain add` yet.

## Before you ship

- Generate the AI art (`scripts/dmg-assets/IMAGE_PROMPTS.md` → `site/hero.png`,
  `site/ornament.png`) and drop it in `site/`. Without it the page falls back
  to a cream gradient + a fleuron rule — fine, just less lush.
- The Download button points at
  `https://github.com/Chartres/markdusk/releases/latest` — publish the GitHub
  release (see `docs/RELEASE_NOTES_v0.1.0.md`) so it resolves.
