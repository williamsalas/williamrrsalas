"""Tests for merge_events.py."""

import unittest
from unittest.mock import patch, MagicMock
import json

import os
import tempfile

from merge_events import BadResponseError, filter_pr_events, load_new_events, merge_events, enrich_pr_events


def make_event(id, type="PullRequestEvent", created_at="2025-08-25T00:00:00Z", **extra):
    event = {"id": id, "type": type, "created_at": created_at}
    event.update(extra)
    return event


class TestFilterPrEvents(unittest.TestCase):
    def test_keeps_pull_request_events(self):
        events = [
            make_event("1", type="PullRequestEvent"),
            make_event("2", type="PushEvent"),
            make_event("3", type="PullRequestEvent"),
        ]
        result = filter_pr_events(events)
        self.assertEqual(len(result), 2)
        self.assertTrue(all(e["type"] == "PullRequestEvent" for e in result))

    def test_returns_empty_for_no_pr_events(self):
        events = [
            make_event("1", type="PushEvent"),
            make_event("2", type="CreateEvent"),
        ]
        self.assertEqual(filter_pr_events(events), [])

    def test_returns_empty_for_empty_input(self):
        self.assertEqual(filter_pr_events([]), [])


class TestMergeEvents(unittest.TestCase):
    def test_deduplication(self):
        new = [make_event("1"), make_event("2")]
        existing = [make_event("2"), make_event("3")]
        result = merge_events(new, existing)
        ids = [e["id"] for e in result]
        self.assertEqual(sorted(ids), ["1", "2", "3"])

    def test_new_events_take_precedence(self):
        new = [make_event("1", action="closed")]
        existing = [make_event("1", action="opened")]
        result = merge_events(new, existing)
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["action"], "closed")

    def test_sorted_by_created_at_descending(self):
        new = [
            make_event("1", created_at="2025-08-20T00:00:00Z"),
            make_event("2", created_at="2025-08-25T00:00:00Z"),
        ]
        existing = [
            make_event("3", created_at="2025-08-22T00:00:00Z"),
        ]
        result = merge_events(new, existing)
        dates = [e["created_at"] for e in result]
        self.assertEqual(dates, sorted(dates, reverse=True))

    def test_cap_enforcement(self):
        events = [make_event(str(i), created_at=f"2025-08-{i+1:02d}T00:00:00Z") for i in range(10)]
        result = merge_events(events, [], max_events=5)
        self.assertEqual(len(result), 5)
        # Should keep the 5 newest (highest dates)
        kept_ids = {e["id"] for e in result}
        self.assertEqual(kept_ids, {"5", "6", "7", "8", "9"})

    def test_empty_new_events(self):
        existing = [make_event("1"), make_event("2")]
        result = merge_events([], existing)
        self.assertEqual(len(result), 2)

    def test_empty_existing_events(self):
        new = [make_event("1"), make_event("2")]
        result = merge_events(new, [])
        self.assertEqual(len(result), 2)

    def test_both_empty(self):
        self.assertEqual(merge_events([], []), [])

    def test_events_without_id_are_skipped(self):
        new = [{"type": "PullRequestEvent", "created_at": "2025-08-25T00:00:00Z"}]
        existing = [make_event("1")]
        result = merge_events(new, existing)
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["id"], "1")


class TestEnrichPrEvents(unittest.TestCase):
    def test_skips_already_enriched_events(self):
        event = {
            "type": "PullRequestEvent",
            "repo": {"name": "owner/repo"},
            "payload": {
                "action": "opened",
                "pull_request": {
                    "number": 1,
                    "title": "existing title",
                    "html_url": "https://github.com/owner/repo/pull/1",
                },
            },
        }
        with patch("merge_events.urllib.request.urlopen") as mock_urlopen:
            result = enrich_pr_events([event])
            mock_urlopen.assert_not_called()
        self.assertEqual(result[0]["payload"]["pull_request"]["title"], "existing title")

    def test_fetches_missing_title_and_url(self):
        event = {
            "type": "PullRequestEvent",
            "repo": {"name": "owner/repo"},
            "payload": {
                "action": "opened",
                "pull_request": {"number": 5},
            },
        }
        api_response = json.dumps({
            "title": "fetched title",
            "html_url": "https://github.com/owner/repo/pull/5",
            "merged": True,
        }).encode()

        mock_resp = MagicMock()
        mock_resp.read.return_value = api_response
        mock_resp.__enter__ = lambda s: s
        mock_resp.__exit__ = MagicMock(return_value=False)

        with patch("merge_events.urllib.request.urlopen", return_value=mock_resp):
            result = enrich_pr_events([event])

        pr = result[0]["payload"]["pull_request"]
        self.assertEqual(pr["title"], "fetched title")
        self.assertEqual(pr["html_url"], "https://github.com/owner/repo/pull/5")
        self.assertTrue(pr["merged"])

    def test_handles_api_failure_gracefully(self):
        event = {
            "type": "PullRequestEvent",
            "repo": {"name": "owner/repo"},
            "payload": {
                "action": "opened",
                "pull_request": {"number": 5},
            },
        }
        with patch(
            "merge_events.urllib.request.urlopen",
            side_effect=Exception("rate limited"),
        ):
            result = enrich_pr_events([event])

        self.assertEqual(len(result), 1)
        self.assertNotIn("title", result[0]["payload"]["pull_request"])


class TestEnrichLookups(unittest.TestCase):
    def event(self, id, action="opened", **details):
        return {
            "id": id,
            "type": "PullRequestEvent",
            "repo": {"name": "owner/repo"},
            "payload": {"action": action, "pull_request": {"number": 5, **details}},
        }

    def enrich(self, events, cached=(), error=None, token=None):
        """Return the PR of each event, and the mock that stands in for GitHub."""
        response = MagicMock()
        response.__enter__.return_value.read.return_value = json.dumps(
            {"title": "fresh title", "html_url": "fresh url", "merged": True}
        ).encode()
        env = {"GITHUB_TOKEN": token} if token else {}
        with patch.dict(os.environ, env, clear=True), patch(
            "merge_events.urllib.request.urlopen", return_value=response, side_effect=error
        ) as urlopen:
            result = enrich_pr_events(events, cached)
        return [e["payload"]["pull_request"] for e in result], urlopen

    def test_looks_up_each_pr_once(self):
        prs, urlopen = self.enrich([self.event("2", "merged"), self.event("1")])
        self.assertEqual(urlopen.call_count, 1)
        self.assertEqual([pr["title"] for pr in prs], ["fresh title", "fresh title"])

    def test_a_failed_lookup_is_not_repeated(self):
        _, urlopen = self.enrich(
            [self.event("2", "merged"), self.event("1")], error=Exception("rate limited")
        )
        self.assertEqual(urlopen.call_count, 1)

    def test_a_failed_lookup_keeps_the_cached_details(self):
        cached = self.event("1", title="cached title", html_url="cached url", merged=False)
        (pr,), _ = self.enrich([self.event("1")], [cached], Exception("rate limited"))
        self.assertEqual(
            pr, {"number": 5, "title": "cached title", "html_url": "cached url", "merged": False}
        )

    def test_a_new_event_does_not_copy_merged_from_an_older_one(self):
        cached = self.event("1", title="cached title", html_url="cached url", merged=False)
        (pr,), _ = self.enrich([self.event("2", "merged")], [cached], Exception("rate limited"))
        self.assertEqual(pr["title"], "cached title")
        # The page falls back to the event's action when this is missing
        self.assertNotIn("merged", pr)

    def test_a_fresh_title_wins_over_the_cached_one(self):
        cached = self.event("1", title="cached title", html_url="cached url", merged=False)
        (pr,), _ = self.enrich([self.event("1")], [cached])
        self.assertEqual(pr["title"], "fresh title")

    def test_sends_the_token_only_if_there_is_one(self):
        for token, expected in (("abc", "Bearer abc"), (None, None)):
            _, urlopen = self.enrich([self.event("1")], token=token)
            request = urlopen.call_args.args[0]
            self.assertEqual(request.get_header("Authorization"), expected)


class TestLoadNewEvents(unittest.TestCase):
    def load(self, text):
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            f.write(text)
        self.addCleanup(os.remove, f.name)
        return load_new_events(f.name)

    def test_returns_a_list_of_events(self):
        events = [make_event("1"), make_event("2", type="PushEvent")]
        self.assertEqual(self.load(json.dumps(events)), events)

    def test_empty_list_is_fine(self):
        self.assertEqual(self.load("[]"), [])

    def test_error_object_includes_github_message_and_docs(self):
        body = {"message": "API rate limit exceeded", "documentation_url": "https://docs.github.com/x"}
        with self.assertRaises(BadResponseError) as ctx:
            self.load(json.dumps(body))
        self.assertIn("API rate limit exceeded", str(ctx.exception))
        self.assertIn("https://docs.github.com/x", str(ctx.exception))

    def test_list_with_items_that_are_not_events(self):
        with self.assertRaises(BadResponseError):
            self.load('["error"]')

    def test_whitespace_only_is_empty(self):
        with self.assertRaisesRegex(BadResponseError, "empty"):
            self.load("  \n")

    def test_invalid_json_shows_start_of_response(self):
        with self.assertRaisesRegex(BadResponseError, "502 Bad Gateway"):
            self.load("<html>\n<body>502 Bad Gateway</body></html>")


if __name__ == "__main__":
    unittest.main()
