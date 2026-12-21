// Rowdy FlightRadar configuration.
//
// APPLE MAPS (MapKit JS) - ACTION NEEDED FROM JI:
// Paste a MapKit JS token (JWT) below to switch the map from the labeled
// OpenStreetMap fallback to real Apple Maps. How Ji gets one:
//   1. Apple Developer account (developer.apple.com) - paid membership.
//   2. Certificates, Identifiers & Profiles -> Identifiers -> create a
//      Maps ID (e.g. maps.com.rowdyai.flightradar).
//   3. Keys -> create a key with MapKit JS enabled; download the .p8 key
//      (only downloadable once) and note the Key ID + Team ID.
//   4. Sign a JWT: header {alg:"ES256", kid:KEY_ID, typ:"JWT"},
//      payload {iss:TEAM_ID, iat:now, exp:now+180days, origin:"https://rowdy-ai-hq.github.io"}
//      signed with the .p8 private key. Apple docs: "Creating a Maps Token".
//   5. Paste that JWT as MAPKIT_TOKEN below and commit. The site then loads
//      MapKit JS from Apple and renders real Apple Maps with plane annotations.
// SECURITY: never commit the .p8 private key. The JWT is short-lived and
// origin-restricted; regenerate before it expires (ideally server-side).
window.ROWDY_CONFIG = {
  MAPKIT_TOKEN: "", // <-- Ji: paste MapKit JS JWT here
  REFRESH_MS: 20000, // real-time ADS-B refresh interval
  CENTER: { lat: 39.5, lon: -98.35 },
};
window.ROWDY_MAPKIT_TOKEN = window.ROWDY_CONFIG.MAPKIT_TOKEN;

// Real-time ADS-B source: adsb.fi open data (free, CORS-enabled) is the
// primary live feed. flights.js requests the adsb.lol shape; this adapter
// routes those requests to adsb.fi and normalizes aircraft[] -> ac[].
(function () {
  var origFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : input.url;
    var m = url && url.match(/api\.adsb\.lol\/v2\/lat\/([\-0-9.]+)\/lon\/([\-0-9.]+)\/dist\/(\d+)/);
    if (!m) return origFetch(input, init);
    var fi = "https://opendata.adsb.fi/api/v2/lat/" + m[1] + "/lon/" + m[2] + "/dist/" + m[3];
    return origFetch(fi, init).then(function (r) {
      if (!r.ok) return r;
      return r.clone().json().then(function (d) {
        var ac = (d.aircraft || []).map(function (a) {
          a.t = a.desc || a.t; return a;
        });
        return new Response(JSON.stringify({ ac: ac, now: d.now }), {
          status: 200, headers: { "content-type": "application/json" }
        });
      }).catch(function () { return r; });
    });
  };
})();

// Second live fallback: airplanes.live (same ac[] shape).
(function () {
  var prevFetch = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : input.url;
    var m = url && url.match(/api\.adsb\.lol\/v2\/lat\/([\-0-9.]+)\/lon\/([\-0-9.]+)\/dist\/(\d+)/);
    if (!m) return prevFetch(input, init);
    return prevFetch(input, init).catch(function () {
      return fetch("https://api.airplanes.live/v2/point/" + m[1] + "/" + m[2] + "/" + m[3], init);
    });
  };
})();
