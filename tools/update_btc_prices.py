"""Update the cached BTC prices, and measure how much BTC each ETF share holds.

BTC trades all day, but the ETF prices stand still while the stock market is
closed. Dividing one by the other is only right while both are moving, so the
ratio is measured during market hours and kept until the next measurement.
"""

import json
import os
import sys
from datetime import datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

FUNDS = ("fbtc", "ibit", "gbtc")
PRICES = ("btc", *FUNDS)

NEW_YORK = ZoneInfo("America/New_York")
MARKET_OPEN = time(9, 30)
MARKET_CLOSE = time(16, 0)
# The market is never closed this long, not even around holidays
MAX_RATIO_AGE = timedelta(days=7)


class BadPricesError(Exception):
    """The response from the worker can't replace the cached prices."""


def is_positive_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and 0 < value < float("inf")


def parse_time(ts):
    if not isinstance(ts, str):
        raise BadPricesError(f"'ts' is not a time: {ts!r}")
    try:
        parsed = datetime.fromisoformat(ts.replace("Z", "+00:00"))
    except ValueError as e:
        raise BadPricesError(f"'ts' is not a time: {ts!r}") from e
    if parsed.tzinfo is None:
        raise BadPricesError(f"'ts' has no time zone: {ts!r}")
    return parsed


def check_prices(data):
    if not isinstance(data, dict):
        raise BadPricesError("The prices are not an object.")
    for key in PRICES:
        if not is_positive_number(data.get(key)):
            raise BadPricesError(f"'{key}' is not a price: {data.get(key)!r}")
    parse_time(data.get("ts"))


def market_was_open(new, old):
    """Whether the ETF prices were moving when the new prices were taken.

    The clock doesn't know about holidays, but on those the ETF prices are
    still the same as in the previous run.
    """
    moment = parse_time(new["ts"]).astimezone(NEW_YORK)
    in_hours = moment.weekday() < 5 and MARKET_OPEN <= moment.time() < MARKET_CLOSE
    return in_hours and all(new[fund] != old.get(fund) for fund in FUNDS)


def update_prices(new, old):
    """Return the prices to cache, or None if the cached ones are as recent."""
    check_prices(new)
    if old and parse_time(new["ts"]) <= parse_time(old.get("ts")):
        return None

    result = {key: new[key] for key in (*PRICES, "ts")}
    if old and market_was_open(new, old):
        result["btcPerShare"] = {fund: round(new[fund] / new["btc"], 10) for fund in FUNDS}
        result["btcPerShareTs"] = new["ts"]
    else:
        result.update({key: old[key] for key in ("btcPerShare", "btcPerShareTs") if key in old})
    return result


def ratio_is_old(cached, now):
    """Whether the last measurement is too long ago.

    Caches from before the time was saved don't have one. The next
    measurement adds it, so they don't count as old.
    """
    ts = cached.get("btcPerShareTs")
    return ts is not None and now - parse_time(ts) > MAX_RATIO_AGE


def check_ratio(cache_path):
    with open(cache_path, encoding="utf-8") as f:
        cached = json.load(f)
    measured = cached.get("btcPerShareTs", "an unknown time")
    if ratio_is_old(cached, datetime.now(timezone.utc)):
        print(f"::error::BTC per ETF share was last measured at {measured}. No run hit market hours since.")
        sys.exit(1)
    print(f"BTC per ETF share was last measured at {measured}.")


def main():
    if sys.argv[1] == "--check-ratio":
        check_ratio(sys.argv[2])
        return

    new_path, cache_path = sys.argv[1], sys.argv[2]
    try:
        with open(new_path, encoding="utf-8") as f:
            new = json.load(f)
        old = {}
        if os.path.exists(cache_path):
            with open(cache_path, encoding="utf-8") as f:
                old = json.load(f)
        result = update_prices(new, old)
    except (BadPricesError, json.JSONDecodeError) as e:
        print(f"Keeping the cached prices. {e}", file=sys.stderr)
        sys.exit(1)

    if result is None:
        print("The worker has nothing newer than the cached prices.")
        return

    with open(cache_path, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2)
        f.write("\n")
    print("Updated:", result)


if __name__ == "__main__":
    main()
