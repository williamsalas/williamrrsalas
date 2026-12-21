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


def enrich_pr_events(events):
    """Fetch title, html_url, and merged from the PR API for events missing them."""
    enriched = []
    for event in events:
        pr = event.get("payload", {}).get("pull_request", {})
        if pr.get("title") and pr.get("html_url"):
            enriched.append(event)
            continue

        repo_name = event.get("repo", {}).get("name")
        number = pr.get("number")
        if not repo_name or not number:
            enriched.append(event)
            continue

        api_url = f"https://api.github.com/repos/{repo_name}/pulls/{number}"
        try:
            req = urllib.request.Request(
                api_url,
                headers={"Accept": "application/vnd.github+json"},
            )
            with urllib.request.urlopen(req) as resp:
                pr_data = json.loads(resp.read())
            pr["title"] = pr_data.get("title")
            pr["html_url"] = pr_data.get("html_url")
            pr["merged"] = pr_data.get("merged")
            print(f"  Enriched PR #{number}: {pr['title']}")
        except Exception as e:
            print(f"  Warning: could not enrich PR #{number}: {e}")

        enriched.append(event)
    return enriched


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

    merged = enrich_pr_events(merge_events(pr_events, existing))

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
