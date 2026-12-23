// Cloudflare Worker - paste into dashboard at https://dash.cloudflare.com
// Requires:
//   - TWELVEDATA_API_KEY secret configured in worker settings
//   - PRICES KV namespace bound to the worker (variable name: PRICES)

const KV_KEY = "btc-prices";
const KV_TTL = 600; // 10 minutes - how long KV data is considered fresh
const EDGE_CACHE_TTL = 60; // 1 minute - short-lived per-PoP layer in front of KV
const API_TIMEOUT_MS = 5000;

function corsHeaders(origin) {
  const allowed =
    origin === "https://williamrrsalas.com" ||
    origin?.startsWith("http://localhost:") ||
    origin?.startsWith("http://127.0.0.1:") ||
    origin?.startsWith("http://[::1]:");
  return {
    "Access-Control-Allow-Origin": allowed ? origin : "",
    "Access-Control-Allow-Methods": "GET",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

function jsonResponse(body, status, origin) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "application/json",
      // Browsers shouldn't hold on to an error after the prices are back
      "Cache-Control":
        status === 200 ? `public, max-age=${EDGE_CACHE_TTL}` : "no-store",
      Vary: "Origin",
      ...corsHeaders(origin),
    },
  });
}

function putInEdgeCache(cacheKey, body) {
  return caches.default.put(
    cacheKey,
    new Response(body, {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": `public, max-age=${EDGE_CACHE_TTL}`,
      },
    }),
  );
}

async function fetchFromTwelvedata(apiKey) {
  const res = await fetch(
    `https://api.twelvedata.com/price?symbol=BTC/USD,FBTC,IBIT,GBTC&apikey=${apiKey}`,
    { signal: AbortSignal.timeout(API_TIMEOUT_MS) },
  );
  if (!res.ok) throw new Error(`Twelvedata HTTP ${res.status}`);
  const data = await res.json();

  const prices = {
    btc: parseFloat(data["BTC/USD"]?.price),
    fbtc: parseFloat(data["FBTC"]?.price),
    ibit: parseFloat(data["IBIT"]?.price),
    gbtc: parseFloat(data["GBTC"]?.price),
  };
  if (!Object.values(prices).every((p) => Number.isFinite(p) && p > 0)) {
    throw new Error("Invalid price data from Twelvedata");
  }
  return JSON.stringify({ ...prices, ts: new Date().toISOString() });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (url.pathname !== "/prices") {
      return jsonResponse(JSON.stringify({ error: "Not found" }), 404, origin);
    }

    // Layer 1: Per-PoP edge cache (fast, but independent per location).
    // The key leaves out the query string, so adding one can't skip the cache.
    const cacheKey = new Request(`${url.origin}/prices`, { method: "GET" });
    const edgeHit = await caches.default.match(cacheKey);
    if (edgeHit) return jsonResponse(edgeHit.body, 200, origin);

    // Layer 2: KV global cache (shared across all PoPs)
    let saved = null;
    try {
      const { value, metadata } = await env.PRICES.getWithMetadata(KV_KEY);
      saved = value;
      if (saved) {
        // Even when it's too old, this goes in the edge cache first. Requests
        // that arrive during a refresh then get it instead of also spending
        // API credits, and a failed refresh is retried once a minute at most.
        await putInEdgeCache(cacheKey, saved);
        const ageSeconds = (Date.now() - (metadata?.ts ?? 0)) / 1000;
        if (ageSeconds < KV_TTL) return jsonResponse(saved, 200, origin);
      }

      // Layer 3: KV stale or missing - fetch from Twelvedata
      const body = await fetchFromTwelvedata(env.TWELVEDATA_API_KEY);
      await Promise.all([
        env.PRICES.put(KV_KEY, body, { metadata: { ts: Date.now() } }),
        putInEdgeCache(cacheKey, body),
      ]);
      return jsonResponse(body, 200, origin);
    } catch (err) {
      console.error(err.message);
      // The last known prices are better than none. The page shows their age.
      if (saved) return jsonResponse(saved, 200, origin);
      return jsonResponse(
        JSON.stringify({ error: "Prices are unavailable" }),
        502,
        origin,
      );
    }
  },
};
