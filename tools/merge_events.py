"""Merge and deduplicate GitHub events for the cached activity feed."""

import json
import os
import sys
import urllib.request
import urllib.error

MAX_EVENTS = 500


class BadResponseError(Exception):
    """The events response from GitHub is not a list of events."""


def load_new_events(path):
    """Read the events response and check that it is a list of event objects.

    GitHub answers errors (rate limits, outages) with an object such as
    {"message": "API rate limit exceeded"}, and a proxy can return an HTML
    page or nothing at all. Raise BadResponseError for all of those, with
    GitHub's own message when it sent one.
    """
    with open(path, encoding="utf-8", errors="replace") as f:
        text = f.read()

    if not text.strip():
        raise BadResponseError("GitHub sent an empty response.")

    try:
        data = json.loads(text)
    except json.JSONDecodeError as e:
        snippet = " ".join(text.split())[:200]
        raise BadResponseError(f"GitHub's response is not valid JSON ({e}). It starts with: {snippet}")

    if isinstance(data, dict):
        message = data.get("message")
        if message:
            detail = f'GitHub answered with an error: "{message}"'
            if data.get("documentation_url"):
                detail += f" (see {data['documentation_url']})"
            raise BadResponseError(detail + ".")
        raise BadResponseError(f"GitHub answered with an object instead of a list of events: {json.dumps(data)[:200]}")

    if not isinstance(data, list):
        raise BadResponseError(f"GitHub's response is not a list of events: {json.dumps(data)[:200]}")

    for item in data:
        if not isinstance(item, dict):
            raise BadResponseError(f"GitHub's response has an item that is not an event: {json.dumps(item)[:200]}")

    return data


def filter_pr_events(events):
    """Keep only PullRequestEvent items."""
    return [e for e in events if e.get("type") == "PullRequestEvent"]


def fetch_pr(repo_name, number):
    """Ask GitHub for one PR. Uses GITHUB_TOKEN if it is set, for a higher rate limit."""
    headers = {"Accept": "application/vnd.github+json"}
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(
        f"https://api.github.com/repos/{repo_name}/pulls/{number}",
        headers=headers,
    )
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read())


def pr_key(event):
    """Identify the PR of an event as (repo, number), or None if either is missing."""
    repo_name = event.get("repo", {}).get("name")
    number = event.get("payload", {}).get("pull_request", {}).get("number")
    return (repo_name, number) if repo_name and number else None


def use_cached_details(event, cached_events):
    """Fill in what the cache knows about the event's PR."""
    pr = event["payload"]["pull_request"]
    for cached in cached_events:
        if pr_key(cached) != pr_key(event):
            continue
        cached_pr = cached["payload"]["pull_request"]
        for field in ("title", "html_url"):
            if cached_pr.get(field) and not pr.get(field):
                pr[field] = cached_pr[field]
        # Another event of the same PR can be from before it was merged
        if cached.get("id") == event.get("id") and "merged" in cached_pr:
            pr.setdefault("merged", cached_pr["merged"])


def enrich_pr_events(events, cached_events=()):
    """Add title, html_url and merged from the PR API to events missing them.

    Each PR is looked up once, however many events it has. If that fails, the
    details from cached_events are used, so a good title is never lost.
    """
    looked_up = {}
    for event in events:
        pr = event.get("payload", {}).get("pull_request", {})
        key = pr_key(event)
        if not key or (pr.get("title") and pr.get("html_url")):
            continue

        if key not in looked_up:
            try:
                looked_up[key] = fetch_pr(*key)
                print(f"  Enriched PR #{key[1]}: {looked_up[key].get('title')}")
            except Exception as e:
                looked_up[key] = None
                print(f"  Warning: could not enrich PR #{key[1]}: {e}")

        pr_data = looked_up[key]
        if pr_data:
            for field in ("title", "html_url", "merged"):
                pr[field] = pr_data.get(field)
        else:
            use_cached_details(event, cached_events)
    return events


def merge_events(new_events, existing_events, max_events=MAX_EVENTS):
    """Combine new and existing events, deduplicate by id, sort newest first.

    When an event id appears in both lists, the version from new_events wins
    so that updated PR state (e.g. open -> merged) is reflected.
    """
    seen = {}
    for event in new_events:
        eid = event.get("id")
        if eid:
            seen[eid] = event
    for event in existing_events:
        eid = event.get("id")
        if eid and eid not in seen:
            seen[eid] = event

    merged = sorted(
        seen.values(),
        key=lambda e: e.get("created_at", ""),
        reverse=True,
    )
    return merged[:max_events]


def main():
    if len(sys.argv) != 3:
        print(f"Usage: {sys.argv[0]} <new-events.json> <cache-file.json>")
        sys.exit(1)

    new_file = sys.argv[1]
    cache_file = sys.argv[2]

    try:
        raw_events = load_new_events(new_file)
    except BadResponseError as e:
        # "::error::" makes GitHub Actions show the message on the run page
        print(f"::error::{str(e).rstrip('.')}. The cache file was left unchanged.")
        sys.exit(1)

    pr_events = filter_pr_events(raw_events)

    existing = []
    if os.path.exists(cache_file):
        with open(cache_file) as f:
            existing = json.load(f)

    merged = enrich_pr_events(merge_events(pr_events, existing), existing)

    os.makedirs(os.path.dirname(cache_file) or ".", exist_ok=True)
    # Write to a temporary file first, so a failed write can't leave a half-written cache
    tmp_file = cache_file + ".tmp"
    with open(tmp_file, "w") as f:
        json.dump(merged, f, indent=2)
        f.write("\n")
    os.replace(tmp_file, cache_file)

    print(f"Merged: {len(pr_events)} new PRs + {len(existing)} existing = {len(merged)} unique events")


if __name__ == "__main__":
    main()
