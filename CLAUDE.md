# williamrrsalas.com

Personal site: React, TypeScript, Vite and LESS, hosted on GitHub Pages.

## Checks

- `bash scripts/check.sh` runs lint, JS tests, Python tests and the build. Run it before you say something is done, because CI runs the same script.
- `npm test` runs only the JS tests. `npm run format` fixes lint errors.
- To see a change working in the real site, use the `verify` skill. Tests run in jsdom, so they miss layout and routing problems.

## Read before you change

- The game, Tiny Atlas, or anything a visitor sees: `docs/DESIGN.md` has what William decided and what was left out on purpose. `GLOSSARY.md` has the words to use.
- Workflows, the worker, saved data or anything with a secret: `docs/THREAT_MODEL.md` says what to protect and what isn't a concern.

## What the code doesn't tell you

- A push to `main` publishes the site, and there is no staging. Work on a branch and open a PR.
- Two scheduled jobs commit to `public/data/` on `main` several times a day. Leave those files out of your changes, or you get merge conflicts and stale data.
- Cloudflare deploys `workers/` when it changes on `main` (Workers Builds). `workers/wrangler.jsonc` replaces the settings in the dashboard, so change them there. Secrets are only in the dashboard.
- The worker caches prices because the Twelvedata plan has few API credits: 8 a minute and 800 a day, and a refresh costs 4. Keep both cache layers.
- The BTC page shows the newest prices from the worker and `public/data/btc-prices.json`, or hardcoded ones if it gets neither. Seeing cached prices without network access is expected, not a bug.
- Don't calculate an ETF's BTC as share price / BTC price. Only BTC trades while the stock market is closed, so that is off by up to 12%. `tools/update_btc_prices.py` measures `btcPerShare` during market hours, and the page uses that.
- The homepage (`index.html`) is the fishing game in `src/fish/`, which doesn't use React. The React app is `/about` and `/btc`.
- Tiny Atlas (`atlas.html`, `src/atlas/`) is a page of its own too, and the only one with Three.js. Each finished world is one data file in `src/atlas/worlds/`. It stays unlinked, `noindex` and out of the sitemap until William decides to launch it.
- GitHub Pages can't serve client-side routes, so every React route needs its own HTML file, like `btc.html`. Add a new one to `vite.config.ts`, to `public/sitemap.xml` and to the list in `public/404.html`, which fixes addresses like `/btc/`.
- `public/preview.png` is the picture for shared links. It was staged by hand with the game's own art, so it doesn't change when the art does.
- PR and repo icons are inline SVG components in `src/components/icons/`, to save requests. Don't swap them for Font Awesome.

## Working with me

- Never merge a PR yourself, because merging publishes. The deny rules in `.claude/settings.json` block it, but threads in a Claude Project don't load them, or the Stop hook.
- Every PR needs a before/after picture or GIF in its body. The `verify` skill has the steps.
- When I decide something about design or security, write it in `docs/`. Cloud sessions can't read the memory on my Mac. The repo is public, so leave out private details and unfinished ideas.
- When you find something with `gh` search, link straight to the file, so I can open it without searching again.
