// Rowdy FlightRadar configuration.
//
// Live ADS-B: the public feeds (adsb.fi / adsb.lol) do not send CORS
// headers that let this GitHub Pages site read them in the browser, which
// left the radar on labeled demo data. ADS-B now goes through the Rowdy
// Cloudflare Worker proxy in /worker/adsb-proxy.js, which fetches the
// feeds server-side, normalizes aircraft[] -> ac[], adds CORS headers,
// and edge-caches each area for 10 seconds. flights.js falls back to the
// direct feeds, then OpenSky, then labeled demo data if the proxy is down.
//
// APPLE MAPS (MapKit JS): paste a MapKit JS JWT as MAPKIT_TOKEN to switch
// from the Esri satellite MapLibre map to Apple Maps satellite. Never
// commit the .p8 private key; the JWT is short-lived and origin-restricted.
window.ROWDY_CONFIG = {
  MAPKIT_TOKEN: "", // <-- Ji: paste MapKit JS JWT here
  ADSB_PROXY: "https://rowdy-adsb-proxy.areturns13.workers.dev",
  REFRESH_MS: 15000, // real-time ADS-B refresh interval
  CENTER: { lat: 39.5, lon: -98.35 },
};
window.ROWDY_MAPKIT_TOKEN = window.ROWDY_CONFIG.MAPKIT_TOKEN;
