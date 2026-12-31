"""Tests for update_btc_prices.py."""

import unittest
from datetime import datetime, timezone

from update_btc_prices import BadPricesError, ratio_is_old, update_prices

RATIO = {"fbtc": 0.00086, "ibit": 0.00056, "gbtc": 0.00076}
# Friday 5 PM in New York
OLD = {"btc": 50000, "fbtc": 43, "ibit": 28, "gbtc": 38, "ts": "2026-12-04T22:00:00Z", "btcPerShare": RATIO, "btcPerShareTs": "2026-12-04T18:00:00Z"}


def prices(ts, **changes):
    return {"btc": 40000, "fbtc": 35, "ibit": 23, "gbtc": 31, "ts": ts, **changes}


class TestUpdatePrices(unittest.TestCase):
    def test_measures_the_ratio_while_the_market_is_open(self):
        result = update_prices(prices("2026-12-07T18:00:00Z"), OLD)
        self.assertEqual(result["btcPerShare"], {"fbtc": 0.000875, "ibit": 0.000575, "gbtc": 0.000775})
        self.assertEqual(result["btcPerShareTs"], "2026-12-07T18:00:00Z")
        self.assertEqual(result["btc"], 40000)

    def test_keeps_the_ratio_while_the_market_is_closed(self):
        closed = {
            "weekend": "2026-12-05T18:00:00Z",
            "before it opens": "2026-12-07T14:29:00Z",
            "after it closes": "2026-12-07T21:00:00Z",
            # 9:29 in New York during daylight saving time
            "before it opens in summer": "2027-07-06T13:29:00Z",
        }
        for name, ts in closed.items():
            with self.subTest(name):
                result = update_prices(prices(ts), OLD)
                self.assertEqual(result["btcPerShare"], RATIO)
                self.assertEqual(result["btcPerShareTs"], OLD["btcPerShareTs"])

    def test_keeps_the_ratio_on_a_holiday(self):
        # Market hours, but the ETF prices are still the ones from the last run
        holiday = prices("2026-12-25T18:00:00Z", fbtc=43, ibit=28, gbtc=38)
        self.assertEqual(update_prices(holiday, OLD)["btcPerShare"], RATIO)

    def test_works_with_a_cache_from_before_the_ratio(self):
        old = {k: v for k, v in OLD.items() if k != "btcPerShare"}
        self.assertNotIn("btcPerShare", update_prices(prices("2026-12-05T18:00:00Z"), old))
        self.assertIn("btcPerShare", update_prices(prices("2026-12-07T18:00:00Z"), old))

    def test_works_with_a_ratio_from_before_its_time_was_saved(self):
        old = {k: v for k, v in OLD.items() if k != "btcPerShareTs"}
        closed = update_prices(prices("2026-12-05T18:00:00Z"), old)
        self.assertEqual(closed["btcPerShare"], RATIO)
        self.assertNotIn("btcPerShareTs", closed)
        self.assertFalse(ratio_is_old(closed, datetime(2027, 1, 1, tzinfo=timezone.utc)))

    def test_says_when_the_ratio_is_old(self):
        self.assertFalse(ratio_is_old(OLD, datetime(2026, 12, 11, 17, tzinfo=timezone.utc)))
        self.assertTrue(ratio_is_old(OLD, datetime(2026, 12, 11, 19, tzinfo=timezone.utc)))

    def test_ignores_prices_that_are_not_newer(self):
        self.assertIsNone(update_prices(prices(OLD["ts"]), OLD))
        self.assertIsNone(update_prices(prices("2026-12-01T18:00:00Z"), OLD))

    def test_rejects_bad_prices(self):
        good = "2026-12-07T18:00:00Z"
        bad = [
            [],
            {"error": "Prices are unavailable"},
            prices(good, btc=0),
            prices(good, fbtc="35"),
            prices(good, ibit=float("nan")),
            prices(good, gbtc=True),
            prices("yesterday"),
            prices("2026-12-07T18:00:00"),
            prices(None),
        ]
        for data in bad:
            with self.subTest(data):
                self.assertRaises(BadPricesError, update_prices, data, OLD)


if __name__ == "__main__":
    unittest.main()
