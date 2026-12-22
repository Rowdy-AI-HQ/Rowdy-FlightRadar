// Rowdy AirMap ADS-B CORS proxy (Cloudflare Worker).
// Public ADS-B feeds do not send CORS headers that let
// https://rowdy-ai-hq.github.io read them in the browser, so the site
// fell back to labeled demo data. This worker fetches live feeds
// server-side with failover, normalizes everything to ac[], adds CORS,
// and edge-caches each area for 10 seconds.
//
// Live failover: adsb.fi -> adsb.lol -> adsb.one -> airplanes.live -> OpenSky. // ADS-B Exchange globe is link-out only here (public scraping/API use // needs their permission/key); set a licensed key before adding it.
// Routes:
//   GET /health
//   GET /v2/lat/{lat}/lon/{lon}/dist/{nm}   (nm clamped 1..250)
//   GET /v2/point/{lat}/{lon}/{nm}          (alias)
//   GET /route/{callsign}                   (ADSBdb flight route)
//   GET /aircraft/{hexOrReg}                (ADSBdb aircraft + photo)
const ALLOWED = new Set(["https://rowdy-ai-hq.github.io", "http://localhost:8000", "http://127.0.0.1:8000", "null"]);
const UA = "RowdyAirMap/1.0 (+https://rowdy-ai-hq.github.io/Rowdy-FlightRadar/)";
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
function json(req, body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...cors(req), ...extra },
  });
}
async function getJson(url, ttl = 10) {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    cf: { cacheTtl: ttl, cacheEverything: true },
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}
function openskyToAc(data) {
  return (data.states || []).filter((s) => s[5] != null && s[6] != null && !s[8]).map((s) => ({
    hex: s[0], flight: (s[1] || "").trim(), lat: s[6], lon: s[5],
    alt_baro: s[7] == null ? 0 : Math.round(s[7] * 3.28084),
    gs: s[9] == null ? 0 : s[9] * 1.94384, track: s[10] || 0,
    baro_rate: s[11] == null ? null : Math.round(s[11] * 196.85),
    squawk: s[14] || "", t: "Live ADS-B", r: "",
  }));
}
const UPSTREAMS = [
  { name: "adsb.fi", run: async (lat, lon, dist) => {
      const d = await getJson("https://opendata.adsb.fi/api/v2/lat/" + lat + "/lon/" + lon + "/dist/" + dist);
      return d.ac || d.aircraft || [];
  } },
  { name: "adsb.lol", run: async (lat, lon, dist) => {
      const d = await getJson("https://api.adsb.lol/v2/lat/" + lat + "/lon/" + lon + "/dist/" + dist);
      return d.ac || d.aircraft || [];
  } },
  { name: "adsb.one", run: async (lat, lon, dist) => {       const d = await getJson("https://api.adsb.one/v2/point/" + lat + "/" + lon + "/" + dist);       return d.ac || d.aircraft || [];     }},     { name: "airplanes.live", run: async (lat, lon, dist) => {
      const d = await getJson("https://api.airplanes.live/v2/point/" + lat + "/" + lon + "/" + dist);
      return d.ac || d.aircraft || [];
  } },
  { name: "OpenSky", run: async (lat, lon, dist) => {
      const dLat = dist / 60, dLon = dist / (60 * Math.max(0.2, Math.cos(lat * Math.PI / 180)));
      const q = "?lamin=" + (lat - dLat) + "&lomin=" + (lon - dLon) + "&lamax=" + (lat + dLat) + "&lomax=" + (lon + dLon);
      return openskyToAc(await getJson("https://opensky-network.org/api/states/all" + q));
  } },
];
async function upstream(lat, lon, dist) {
  const tried = [];
  for (const up of UPSTREAMS) {
    try {
      const ac = await up.run(lat, lon, dist);
      if (Array.isArray(ac) && ac.length) return { source: up.name, ac, tried };
      tried.push(up.name + ": empty");
    } catch (e) {
      tried.push(up.name + ": " + (e && e.message ? e.message : e));
    }
  }
  throw new Error(tried.join("; "));
}
async function cachedJson(request, ctx, cachePath, ttl, producer) {
  const cache = caches.default;
  const key = new Request("https://rowdy-adsb-proxy.cache" + cachePath);
  const hit = await cache.match(key);
  if (hit) {
    return new Response(await hit.text(), {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=" + ttl, "X-Rowdy-Cache": "hit", ...cors(request) },
    });
  }
  const payload = JSON.stringify(await producer());
  ctx.waitUntil(cache.put(key, new Response(payload, {
    headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=" + ttl, ...cors(request) },
  })));
  return new Response(payload, {
    status: 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=" + ttl, "X-Rowdy-Cache": "miss", ...cors(request) },
  });
}
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(request) });
    if (request.method !== "GET") return json(request, { error: "GET only" }, 405);
    if (url.pathname === "/v2/world") {       const dist = Math.max(1, Math.min(250, Number(url.searchParams.get("dist") || 250)));       const raw = url.searchParams.get("centers") || "49,-123;61,-150;39.5,-98.35;40,-75;33,-84;30,-95;37,-120;19,-99;4,-74;-12,-77;-23,-46;-34,-58;-33,-70;51,0;50,8;41,2;45,9;59,18;52,21;41,29;30,31;33,-7;6,3;-1,36;-26,28;25,55;28,77;19,72;13,100;1,103;22,114;31,121;37,127;35,139;55,37;-33,151;-37,144;-27,153;-31,115;-36,174";       const centers = raw.split(";").map(s => s.split(",").map(Number)).filter(c => Number.isFinite(c[0]) && Number.isFinite(c[1]) && Math.abs(c[0]) <= 90 && Math.abs(c[1]) <= 180).slice(0, 48);       if (!centers.length) return json(request, { error: "bad centers" }, 400);       try {         return await cachedJson(request, ctx, "/world/" + centers.map(c => c.join(",")).join(";") + "/" + dist, 10, async () => {           const settled = await Promise.allSettled(centers.map(c => upstream(c[0], c[1], dist)));           const byHex = new Map(); let rawCount = 0; const sources = new Set();           for (const s of settled) {             if (s.status !== "fulfilled") continue;             sources.add(s.value.source);             for (const a of s.value.ac || []) {               rawCount++;               if (!a || !a.hex) continue;               const prev = byHex.get(a.hex);               if (!prev || (a.seen_pos ?? 999) < (prev.seen_pos ?? 999)) {                 byHex.set(a.hex, { hex:a.hex, flight:a.flight, r:a.r, t:a.t, lat:a.lat, lon:a.lon, alt_baro:a.alt_baro, gs:a.gs, track:a.track, baro_rate:a.baro_rate, squawk:a.squawk, seen_pos:a.seen_pos });               }             }           }           const ac = [...byHex.values()];           return { ok: ac.length > 0, live: ac.length > 0, count: ac.length, ac, aircraft: ac, total: ac.length, centers: centers.length, raw: rawCount, deduped: rawCount - ac.length, source: [...sources].join("+") || "worldwide", via: "cloudflare-worker-world" };         });       } catch (e) {         return json(request, { error: "worldwide ADS-B unavailable", detail: String(e.message || e), ac: [], total: 0 }, 502);       }     }     const metar = url.pathname.match(/^\/metar\/([A-Za-z0-9]{3,4})\/?$/);     if (metar) {       const icao = metar[1].toUpperCase();       try {         return await cachedJson(request, ctx, "/metar/" + icao, 300, async () => {           const d = await getJson("https://aviationweather.gov/api/data/metar?ids=" + icao + "&format=json", 300);           return { source: "AviationWeather.gov", icao, metar: Array.isArray(d) ? d[0] || null : d };         });       } catch (e) {         return json(request, { source: "AviationWeather.gov", icao, metar: null, error: String(e.message || e) }, 200);       }     }     if (url.pathname === "/health" || (url.pathname === "/" && !url.searchParams.get("lat"))) {
      return json(request, {
        ok: true, service: "rowdy-adsb-proxy",
        usage: "/v2/lat/{lat}/lon/{lon}/dist/{nm}",
        liveFailover: UPSTREAMS.map((u) => u.name),
        enrichment: ["ADSBdb /route/{callsign}", "ADSBdb /aircraft/{hex}"],
      });
    }
    const route = url.pathname.match(/^\/route\/([A-Za-z0-9]{2,10})\/?$/);
    if (route) {
      const cs = route[1].toUpperCase();
      try {
        return await cachedJson(request, ctx, "/route/" + cs, 3600, async () => {
          const d = await getJson("https://api.adsbdb.com/v0/callsign/" + cs, 3600);
          return { source: "ADSBdb", flightroute: (d.response && d.response.flightroute) || null };
        });
      } catch (e) {
        return json(request, { source: "ADSBdb", flightroute: null, error: String(e.message || e) }, 200);
      }
    }
    const acft = url.pathname.match(/^\/aircraft\/([A-Za-z0-9-]{2,12})\/?$/);
    if (acft) {
      const id = acft[1].toLowerCase();
      try {
        return await cachedJson(request, ctx, "/aircraft/" + id, 86400, async () => {
          const d = await getJson("https://api.adsbdb.com/v0/aircraft/" + id, 86400);
          return { source: "ADSBdb", aircraft: (d.response && d.response.aircraft) || null };
        });
      } catch (e) {
        return json(request, { source: "ADSBdb", aircraft: null, error: String(e.message || e) }, 200);
      }
    }
    if (url.pathname === "/v2/world") {
      const dist = Math.max(1, Math.min(250, Number(url.searchParams.get("dist") || 250)));
      const raw = url.searchParams.get("centers") || "49,-123;61,-150;39.5,-98.35;40,-75;33,-84;30,-95;37,-120;19,-99;4,-74;-12,-77;-23,-46;-34,-58;-33,-70;51,0;50,8;41,2;45,9;59,18;52,21;41,29;30,31;33,-7;6,3;-1,36;-26,28;25,55;28,77;19,72;13,100;1,103;22,114;31,121;37,127;35,139;55,37;-33,151;-37,144;-27,153;-31,115;-36,174";
      const centers = raw.split(";").map(s => s.split(",").map(Number)).filter(c => Number.isFinite(c[0]) && Number.isFinite(c[1]) && Math.abs(c[0]) <= 90 && Math.abs(c[1]) <= 180).slice(0, 48);
      if (!centers.length) return json(request, { error: "bad centers" }, 400);
      try {
        return await cachedJson(request, ctx, "/world/" + centers.map(c => c.join(",")).join(";") + "/" + dist, 10, async () => {
          const settled = await Promise.allSettled(centers.map(c => upstream(c[0], c[1], dist)));
          const byHex = new Map(); let rawCount = 0; const sources = new Set();
          for (const s of settled) {
            if (s.status !== "fulfilled") continue;
            sources.add(s.value.source);
            for (const a of s.value.ac || []) {
              rawCount++;
              if (!a || !a.hex) continue;
              const prev = byHex.get(a.hex);
              if (!prev || (a.seen_pos ?? 999) < (prev.seen_pos ?? 999)) {
                byHex.set(a.hex, { hex:a.hex, flight:a.flight, r:a.r, t:a.t, lat:a.lat, lon:a.lon, alt_baro:a.alt_baro, gs:a.gs, track:a.track, baro_rate:a.baro_rate, squawk:a.squawk, seen_pos:a.seen_pos });
              }
            }
          }
          const ac = [...byHex.values()];
          return { ok: ac.length > 0, live: ac.length > 0, count: ac.length, ac, aircraft: ac, total: ac.length, centers: centers.length, raw: rawCount, deduped: rawCount - ac.length, source: [...sources].join("+") || "worldwide", via: "cloudflare-worker-world" };
        });
      } catch (e) {
        return json(request, { error: "worldwide ADS-B unavailable", detail: String(e.message || e), ac: [], total: 0 }, 502);
      }
    }
    const m = url.pathname.match(/^\/v2\/lat\/(-?[0-9.]+)\/lon\/(-?[0-9.]+)\/dist\/(\d+)\/?$/) ||
      url.pathname.match(/^\/v2\/point\/(-?[0-9.]+)\/(-?[0-9.]+)\/(\d+)\/?$/);
    const m2 = m || (url.searchParams.get("lat") ? [null, url.searchParams.get("lat"), url.searchParams.get("lon"), url.searchParams.get("dist") || "250"] : null); if (!m2) return json(request, { ok: false, live: false, count: 0, ac: [], error: "not found", usage: "/?lat={lat}&lon={lon}&dist={nm}" }, 404);
    const lat = Math.max(-90, Math.min(90, Number(m2[1])));
    const lon = Math.max(-180, Math.min(180, Number(m2[2])));
    const dist = Math.max(1, Math.min(250, Number(m2[3])));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return json(request, { error: "bad lat/lon" }, 400);
    try {
      return await cachedJson(request, ctx, "/v2/" + lat + "/" + lon + "/" + dist, 10, async () => {
        const r = await upstream(lat, lon, dist);
        return { ok: r.ac.length > 0, live: r.ac.length > 0, count: r.ac.length, ac: r.ac, aircraft: r.ac, total: r.ac.length, source: r.source, via: "cloudflare-worker-proxy", tried: r.tried, now: Date.now() };
      });
    } catch (e) {
      return json(request, { error: "all ADS-B upstreams unavailable", detail: String(e.message || e), ac: [], total: 0 }, 502);
    }
  },
};
