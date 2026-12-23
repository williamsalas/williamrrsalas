// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import worker from "./btc-prices-worker.js";

const SAVED = JSON.stringify({
  btc: 48000,
  fbtc: 41,
  ibit: 27,
  gbtc: 36,
  ts: "2026-12-22T12:00:00.000Z",
});
const FROM_API = {
  "BTC/USD": { price: "50000" },
  FBTC: { price: "43" },
  IBIT: { price: "28" },
  GBTC: { price: "38" },
};

let edge;
let kv;

function savedMinutesAgo(minutes) {
  kv = { value: SAVED, metadata: { ts: Date.now() - minutes * 60_000 } };
}

function get(path = "/prices") {
  const request = new Request(`https://worker.test${path}`, {
    headers: { Origin: "https://williamrrsalas.com" },
  });
  return worker.fetch(request, {
    TWELVEDATA_API_KEY: "key",
    PRICES: {
      getWithMetadata: async () => kv,
      put: async (_key, value, { metadata }) => {
        kv = { value, metadata };
      },
    },
  });
}

beforeEach(() => {
  edge = new Map();
  kv = { value: null, metadata: null };
  vi.stubGlobal("caches", {
    default: {
      match: async (request) => edge.get(request.url)?.clone(),
      put: async (request, response) => void edge.set(request.url, response),
    },
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(FROM_API)),
  );
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("btc-prices-worker", () => {
  it("fetches and saves prices when nothing is cached", async () => {
    const res = await get();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ btc: 50000, fbtc: 43 });
    expect(JSON.parse(kv.value).btc).toBe(50000);
  });

  it("doesn't spend credits while the saved prices are fresh", async () => {
    savedMinutesAgo(9);
    expect(await (await get()).json()).toMatchObject({ btc: 48000 });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("can't be made to skip the edge cache with a query string", async () => {
    await get();
    kv = { value: null, metadata: null };
    await get("/prices?x=1");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["is out of credits", async () => new Response("{}", { status: 429 })],
    ["can't be reached", async () => Promise.reject(new Error("down"))],
    ["sends an error body", async () => Response.json({ code: 429 })],
    [
      "sends a price of zero",
      async () => Response.json({ ...FROM_API, FBTC: { price: "0" } }),
    ],
  ])("serves the saved prices when Twelvedata %s", async (_name, answer) => {
    savedMinutesAgo(11);
    fetch.mockImplementation(answer);

    const res = await get();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(JSON.parse(SAVED));

    // The next visitor doesn't trigger another failing call right away
    await get();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("serves the saved prices to requests that arrive during a refresh", async () => {
    savedMinutesAgo(11);
    let finish;
    fetch.mockImplementation(() => new Promise((r) => (finish = r)));

    const first = get();
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    const others = await Promise.all([get(), get(), get()]);
    for (const res of others) {
      expect(await res.json()).toMatchObject({ btc: 48000 });
    }
    finish(Response.json(FROM_API));

    expect(await (await first).json()).toMatchObject({ btc: 50000 });
    expect(await (await get()).json()).toMatchObject({ btc: 50000 });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("sends an error that browsers don't cache when it has no prices", async () => {
    fetch.mockImplementation(async () => new Response("{}", { status: 500 }));
    const res = await get();
    expect(res.status).toBe(502);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("allows the site to read prices from the edge cache", async () => {
    await get();
    const res = await get();
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe(
      "https://williamrrsalas.com",
    );
  });
});
