---
name: verify
description: Run the real site or the events job to confirm a change works. Use after changing src/, public/, index.html or tools/, and before opening a PR.
---

# Verify a change for real

Do the part that matches what you changed. `scripts/check.sh` still has to pass as well.

## The site

1. Build it and serve the build. This is what gets published, unlike the dev server.

   ```bash
   npm run build
   npx vite preview --port 4173 --strictPort > /tmp/preview.log 2>&1 & echo $! > /tmp/preview.pid
   ```

2. Check that the pages and data are served:

   ```bash
   for p in / /about /btc /fish/ /data/btc-prices.json /data/github-events.json; do
     curl -s --retry 5 --retry-connrefused -o /dev/null -w "%{http_code} $p\n" "http://localhost:4173$p"
   done
   ```

3. A 200 only proves that a file was served. If you have a browser, open the page you changed at desktop and phone width, use the feature, and check the console for errors. `/` is the fishing game: catch a fish and open the "hi" card. `/about` lists recent PRs. `/btc` shows a price and lets you add an entry.
4. Stop the server: `kill "$(cat /tmp/preview.pid)"`

Without network access, the BTC page uses cached prices and the console shows failed requests to `workers.dev`. Those are expected. Google Analytics only loads on the real site.

## The events job

Run it on a copy, because it overwrites the file you give it:

```bash
cp public/data/github-events.json /tmp/events.json
echo '[]' > /tmp/new-events.json
python3 tools/merge_events.py /tmp/new-events.json /tmp/events.json; echo "exit $?"
cmp public/data/github-events.json /tmp/events.json && echo unchanged
```

Then put the input you care about in `/tmp/new-events.json` and run it again.

## Report

Say what you ran, what you saw, and what you couldn't check. If you had no browser, say that nobody has looked at the page.
