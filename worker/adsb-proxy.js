// Rowdy FlightRadar ADS-B CORS proxy (Cloudflare Worker).
// Public ADS-B feeds (adsb.fi / adsb.lol) do not send CORS headers that
// let https://rowdy-ai-hq.github.io read them in the browser, so the site
// fell back to labeled demo data. This worker fetches the same live feeds
// server-side, normalizes aircraft[] -> ac[], adds CORS, edge-caches 10s.
// Routes: GET /health, GET /v2/lat/{lat}/lon/{lon}/dist/{nm}
const ALLOWED = new Set(["https://rowdy-ai-hq.github.io", "http://localhost:8000", "http://127.0.0.1:8000"]);
function cors(req) {
  const o = req.headers.get("Origin") || "";
  return {
    "Access-Control-Allow-Origin": ALLOWED.has(o) ? o : "https://rowdy-ai-hq.github.io",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}
function json(req, body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...cors(req) } });
}
const UPSTREAMS = [
  { name: "adsb.fi", url: (a, b, d) => `https://opendata.adsb.fi/api/v2/lat/${a}/lon/${b}/dist/${d}` },
  { name: "adsb.lol", url: (a, b, d) => `https://api.adsb.lol/v2/lat/${a}/lon/${b}/dist/${d}` },
];
async function upstream(lat, lon, dist) {
  let last = "no upstream";
  for (const up of UPSTREAMS) {
    try {
      const res = await fetch(up.url(lat, lon, dist), {
        headers: { "User-Agent": "RowdyFlightRadar/1.0 (+https://rowdy-ai-hq.github.io/Rowdy-FlightRadar/)", Accept: "application/json" },
        cf: { cacheTtl: 10, cacheEverything: true },
      });
      if (!res.ok) { last = up.name + " HTTP " + res.status; continue; }
      const data = await res.json();
      const ac = data.ac || data.aircraft || [];
      if (!Array.isArray(ac)) { last = up.name + " no aircraft array"; continue; }
      return { source: up.name, ac, now: data.now || Date.now() };
    } catch (e) { last = up.name + ": " + (e && e.message ? e.message : e); }
  }
  throw new Error(last);
}
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(request) });
    if (request.method !== "GET") return json(request, { error: "GET only" }, 405);
    if (url.pathname === "/" || url.pathname === "/health") {
      return json(request, { ok: true, service: "rowdy-adsb-proxy", usage: "/v2/lat/{lat}/lon/{lon}/dist/{nm}", upstreams: UPSTREAMS.map((u) => u.name) });
    }
    const m = url.pathname.match(/^\/v2\/lat\/(-?[0-9.]+)\/lon\/(-?[0-9.]+)\/dist\/(\d+)\/?$/) ||
      url.pathname.match(/^\/v2\/point\/(-?[0-9.]+)\/(-?[0-9.]+)\/(\d+)\/?$/);
    if (!m) return json(request, { error: "not found", usage: "/v2/lat/{lat}/lon/{lon}/dist/{nm}" }, 404);
    const lat = Math.max(-90, Math.min(90, Number(m[1])));
    const lon = Math.max(-180, Math.min(180, Number(m[2])));
    const dist = Math.max(1, Math.min(250, Number(m[3])));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return json(request, { error: "bad lat/lon" }, 400);
    const cache = caches.default;
    const key = new Request(`https://rowdy-adsb-proxy.cache/v2/${lat}/${lon}/${dist}`);
    const hit = await cache.match(key);
    if (hit) {
      return new Response(await hit.text(), { status: 200, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=10", "X-Rowdy-Cache": "hit", ...cors(request) } });
    }
    try {
      const r = await upstream(lat, lon, dist);
      const payload = JSON.stringify({ ac: r.ac, aircraft: r.ac, total: r.ac.length, source: r.source, via: "cloudflare-worker-proxy", now: r.now });
      ctx.waitUntil(cache.put(key, new Response(payload, { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=10" } })));
      return new Response(payload, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=10", "X-Rowdy-Cache": "miss", ...cors(request) } });
    } catch (e) {
      return json(request, { error: "upstream ADS-B unavailable", detail: String(e.message || e), ac: [], total: 0 }, 502);
    }
  },
};
