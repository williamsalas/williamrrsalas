---
name: verify
description: Run the real site or the events job to confirm a change works. Use after changing src/, public/, tools/ or a page's HTML, and before opening a PR. Not for docs or tests alone. Also has the steps for the before/after picture in a PR.
---

# Verify a change for real

Do the part that matches what you changed. `scripts/check.sh` still has to pass as well.

## The site

1. Build it and serve the build. This is what gets published, unlike the dev server. Vite takes the next free port, because another session's server may be on 4173, and checking that one says nothing about your change.

   ```bash
   npm run build
   NO_COLOR=1 node_modules/.bin/vite preview --port 4173 > node_modules/.preview.log 2>&1 & echo $! > node_modules/.preview.pid
   ```

2. Check that the pages and data are served, at the address in the log:

   ```bash
   url=$(grep -o 'http://localhost:[0-9]*' node_modules/.preview.log); echo "$url"
   for p in / /about /btc /atlas /fish/ /data/btc-prices.json /data/github-events.json; do
     curl -s --retry 5 --retry-connrefused -o /dev/null -w "%{http_code} $p\n" "$url$p"
   done
   ```

3. A 200 only proves that a file was served. If you have a browser, open the page you changed at desktop and phone width, use the feature, and check the console for errors. `/` is the fishing game: catch a fish and open the "hi" card. `/about` lists recent PRs. `/btc` shows a price and lets you add an entry. `/atlas` lets you pick regions, open the board and walk around in a world.
4. Try to break what you changed. Pick what fits:
   - **Saves:** reload halfway, start with an empty `localStorage`, and start with a damaged value in `gone-fishing` (the game), `btc-holdings-btc` (the BTC page) or `tiny-atlas` (the atlas). Set it from `/about`, because the game saves over it when its page closes. Nothing valid may get lost.
   - **Input:** keyboard only, double taps, and Escape halfway.
   - **Screen:** 375 px wide, a phone held sideways, and `prefers-reduced-motion`.
   - **BTC page:** odd amounts such as `0`, `.` and a very long number, and prices that don't load.
5. Stop the server: `kill "$(cat node_modules/.preview.pid)"`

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

## The before/after picture

1. Build `origin/main` in a separate worktree for "before", and your branch for "after". Capture both in the same state and at the same size, and put them side by side with labels. If nothing visible changed, show the effect, such as the output of a job.
2. Push the picture to its own ref, so it stays out of `main` and GitHub shows no banner for a new branch:

   ```bash
   name=my-change-before-after
   blob=$(git hash-object -w "/path/to/$name.png")
   tree=$(printf '100644 blob %s\t%s\n' "$blob" "$name.png" | git mktree)
   commit=$(git commit-tree "$tree" -m "$name")
   git push origin "${commit}:refs/pr-assets/$name"
   echo "https://raw.githubusercontent.com/williamsalas/williamrrsalas/$commit/$name.png"
   ```

3. Open that URL to check that it loads, put it in the PR body with alt text, and say there that deleting the ref can break the picture.

## Report

Say what you ran, what you saw, and what you couldn't check. If you had no browser, say that nobody has looked at the page.
