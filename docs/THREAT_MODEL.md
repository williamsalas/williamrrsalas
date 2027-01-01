# Threat model

What is worth protecting on this site, and what isn't. Use it to decide how careful a change has to be.

The site is static and the repo is public. There are no accounts, no database and no server besides one price worker.

## Worth protecting

- **`main`.** Whatever lands there is published within minutes. Only PRs with a passing `check` get in. The one exception is `DATA_DEPLOY_KEY`, which lets the data jobs push directly, so only `main` may read it.
- **What visitors saved.** BTC holdings and game saves exist only in their browser's `localStorage`. Holdings never leave it: not to the worker, not to Google Analytics, not in a URL. The only copy is a backup the visitor may have downloaded, so losing them is as bad as leaking them.
- **The regions someone picks in Tiny Atlas.** They are DNA results, and the spots they have seen hint at them. Like the BTC holdings, both stay in `localStorage`: not in a URL, not in Google Analytics. William's own are in the repo, because he decided that they can be.
- **`TWELVEDATA_API_KEY`.** It is only in Cloudflare. It never goes in the repo, in logs or in a response.
- **The API credits.** Anyone can call the worker, so a request must not be able to skip its caches.

## Don't trust

- **Backup files** that a visitor restores on the BTC page, and anything read from `localStorage`. Check the shape, and keep what is valid.
- **Answers from Twelvedata and GitHub.** A bad or empty one must not replace good data in `public/data/`.
- **Text from GitHub events**, such as PR titles. Render it as text, never as HTML.

## Not a concern

- Cheating in the game or editing your own save. The compendium has a cheat on purpose.
- Someone reading the prices or `public/data/`. All of it is public. CORS on the worker is there for browsers and isn't access control.
- Logins, sessions and CSRF, because there is nothing to log in to.
