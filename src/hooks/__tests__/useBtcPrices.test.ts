import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { useBtcPrices } from "../useBtcPrices.ts";
import { DEFAULT_PRICES } from "../../lib/btc.ts";

const mockWorkerResponse = {
  btc: 97432.15,
  fbtc: 84.23,
  ibit: 55.12,
  gbtc: 76.45,
  ts: "2026-03-01T14:30:00Z",
};

const RATIO = { fbtc: 0.00086, ibit: 0.00056, gbtc: 0.00078 };

const mockCachedResponse = {
  btc: 72508.44,
  fbtc: 63.68,
  ibit: 41.45,
  gbtc: 56.975,
  ts: "2026-02-28T18:00:00Z",
  btcPerShare: RATIO,
};

type Answer = () => Promise<Response>;
const ok =
  (body: unknown): Answer =>
  async () =>
    Response.json(body);
const fails: Answer = () => Promise.reject(new Error("down"));
const hangs: Answer = () => new Promise(() => {});

function mockFetch(worker: Answer, cached: Answer) {
  return vi
    .spyOn(globalThis, "fetch")
    .mockImplementation((url) =>
      String(url).includes("workers.dev") ? worker() : cached(),
    );
}

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

async function loadPrices() {
  const { result } = renderHook(() => useBtcPrices());
  await waitFor(() => expect(result.current.loading).toBe(false));
  return result.current.prices;
}

describe("useBtcPrices", () => {
  it("starts in loading state", () => {
    mockFetch(hangs, hangs);
    const { result } = renderHook(() => useBtcPrices());
    expect(result.current.loading).toBe(true);
  });

  it("returns live prices with the cached BTC per share", async () => {
    mockFetch(ok(mockWorkerResponse), ok(mockCachedResponse));
    expect(await loadPrices()).toEqual({
      ...mockWorkerResponse,
      btcPerShare: RATIO,
      source: "live",
    });
  });

  it("falls back to cached prices when worker fails", async () => {
    mockFetch(fails, ok(mockCachedResponse));
    const prices = await loadPrices();
    expect(prices.source).toBe("cached");
    expect(prices.btc).toBe(72508.44);
  });

  it("uses the cached prices when the worker's are older", async () => {
    mockFetch(
      ok({ ...mockWorkerResponse, ts: "2026-02-01T00:00:00Z" }),
      ok(mockCachedResponse),
    );
    expect((await loadPrices()).source).toBe("cached");
  });

  it("falls back to defaults when both sources fail", async () => {
    mockFetch(fails, fails);
    const prices = await loadPrices();
    expect(prices.source).toBe("default");
    expect(prices.btc).toBe(DEFAULT_PRICES.btc);
  });

  it.each([
    ["shape", { invalid: true }],
    ["price", { ...mockWorkerResponse, btc: 0 }],
    ["time", { ...mockWorkerResponse, ts: "soon" }],
  ])("rejects a response with an invalid %s", async (_name, body) => {
    mockFetch(ok(body), fails);
    expect((await loadPrices()).source).toBe("default");
  });

  it("doesn't wait long for a slow worker", async () => {
    vi.useFakeTimers();
    let answer = (_: Response) => {};
    mockFetch(
      () => new Promise((resolve) => (answer = resolve)),
      ok(mockCachedResponse),
    );
    const { result } = renderHook(() => useBtcPrices());

    await act(() => vi.advanceTimersByTimeAsync(2_400));
    expect(result.current.loading).toBe(true);
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(result.current.prices.source).toBe("cached");

    answer(Response.json(mockWorkerResponse));
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current.prices.source).toBe("live");
  });

  it("gets new prices every 10 minutes, but not in a hidden tab", async () => {
    vi.useFakeTimers();
    const visibility = vi
      .spyOn(document, "visibilityState", "get")
      .mockReturnValue("visible");
    const fetch = mockFetch(ok(mockWorkerResponse), ok(mockCachedResponse));
    renderHook(() => useBtcPrices());
    const workerCalls = () =>
      fetch.mock.calls.filter(([url]) => String(url).includes("workers.dev"))
        .length;

    await act(() => vi.advanceTimersByTimeAsync(9 * 60_000));
    expect(workerCalls()).toBe(1);
    await act(() => vi.advanceTimersByTimeAsync(2 * 60_000));
    expect(workerCalls()).toBe(2);

    visibility.mockReturnValue("hidden");
    await act(() => vi.advanceTimersByTimeAsync(60 * 60_000));
    expect(workerCalls()).toBe(2);

    visibility.mockReturnValue("visible");
    document.dispatchEvent(new Event("visibilitychange"));
    expect(workerCalls()).toBe(3);
  });

  it("tries again after a minute when the worker fails", async () => {
    vi.useFakeTimers();
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
    let worker = fails;
    mockFetch(() => worker(), fails);
    const { result } = renderHook(() => useBtcPrices());
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current.prices.source).toBe("default");

    worker = ok(mockWorkerResponse);
    await act(() => vi.advanceTimersByTimeAsync(2 * 60_000));
    expect(result.current.prices.source).toBe("live");
  });
});
