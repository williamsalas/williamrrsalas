"""Acceptance tests: the events job survives bad GitHub responses.

They run merge_events.py the way the workflow does and only look at the exit
code, the output and the cache file, so the fix can be written in any way.
"""

import json
import os
import subprocess
import sys
import tempfile
import unittest

SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "merge_events.py")


def pr_event(id, created_at, title="A title"):
    # The title and URL are set, so the script has nothing to fetch
    return {
        "id": id,
        "type": "PullRequestEvent",
        "created_at": created_at,
        "repo": {"name": "owner/repo"},
        "payload": {
            "action": "opened",
            "pull_request": {
                "number": int(id),
                "title": title,
                "html_url": f"https://github.com/owner/repo/pull/{id}",
            },
        },
    }


OLD = pr_event("1", "2026-01-01T00:00:00Z")
NEW = pr_event("2", "2026-01-02T00:00:00Z")


class EventsJobTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.response = os.path.join(folder.name, "new-events.json")
        self.cache = os.path.join(folder.name, "github-events.json")
        with open(self.cache, "w") as f:
            json.dump([OLD], f)
        self.cache_before = self.read_cache()

    def read_cache(self):
        with open(self.cache, "rb") as f:
            return f.read()

    def run_job(self, response):
        with open(self.response, "w") as f:
            f.write(response)
        return subprocess.run(
            [sys.executable, SCRIPT, self.response, self.cache],
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            universal_newlines=True,
            timeout=30,
        )


class TestBadResponses(EventsJobTest):
    def assert_rejected(self, response):
        result = self.run_job(response)
        self.assertNotEqual(result.returncode, 0, "the job has to fail")
        self.assertEqual(self.read_cache(), self.cache_before, "the cache changed")
        self.assertNotIn("Traceback", result.stdout, "a crash is not a clear message")
        self.assertTrue(result.stdout.strip(), "the job has to say what went wrong")
        return result.stdout

    def test_error_response_shows_what_github_said(self):
        output = self.assert_rejected('{"message": "API rate limit exceeded"}')
        self.assertIn("API rate limit exceeded", output)

    def test_error_response_without_a_message(self):
        self.assert_rejected('{"status": "500"}')

    def test_html_error_page(self):
        self.assert_rejected("<html><body>502 Bad Gateway</body></html>")

    def test_response_cut_off_halfway(self):
        self.assert_rejected(json.dumps([NEW])[:-20])

    def test_empty_response(self):
        self.assert_rejected("")

    def test_json_that_is_not_a_list(self):
        for response in ("null", '"error"', "42"):
            with self.subTest(response=response):
                self.assert_rejected(response)


class TestNormalResponses(EventsJobTest):
    def merge(self, events):
        result = self.run_job(json.dumps(events))
        self.assertEqual(result.returncode, 0, result.stdout)
        return json.loads(self.read_cache())

    def test_new_events_are_added_newest_first(self):
        self.assertEqual(self.merge([NEW]), [NEW, OLD])

    def test_known_event_is_updated(self):
        updated = pr_event("1", "2026-01-01T00:00:00Z", title="A new title")
        self.assertEqual(self.merge([updated]), [updated])

    def test_other_event_types_are_ignored(self):
        push = {"id": "3", "type": "PushEvent", "created_at": "2026-01-03T00:00:00Z"}
        self.assertEqual(self.merge([push]), [OLD])

    def test_no_new_events_keeps_the_cache(self):
        self.assertEqual(self.merge([]), [OLD])


if __name__ == "__main__":
    unittest.main()
