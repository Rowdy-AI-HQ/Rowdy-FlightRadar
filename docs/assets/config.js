// Rowdy FlightRadar configuration.
//
// Sources used, with failover:
//   Live ADS-B: Cloudflare Worker proxy (/worker/adsb-proxy.js) trying
//     adsb.fi -> adsb.lol -> airplanes.live -> OpenSky server-side, then
//     the same feeds direct from the browser, then labeled demo data.
//     The public feeds block browser CORS, which is why the proxy exists.
//   Map: MapLibre + Esri World Imagery satellite photo tiles + labels.
//   Weather radar: RainViewer. ATC audio: LiveATC.net (link-out).
//   Routes + aircraft photos: ADSBdb (via the proxy when available).
//   AI chat: APIv2 worker.
//
// APPLE MAPS (MapKit JS): paste a MapKit JS JWT as MAPKIT_TOKEN to switch
// from the Esri satellite MapLibre map to Apple Maps satellite. Never
// commit the .p8 private key; the JWT is short-lived and origin-restricted.
window.ROWDY_CONFIG = {
  MAPKIT_TOKEN: "", // <-- Ji: paste MapKit JS JWT here
  ADSB_PROXY: "https://rowdy-adsb-proxy.areturns13.workers.dev",
  REFRESH_MS: 10000, // live ADS-B refresh; planes glide between updates
  CENTER: { lat: 39.5, lon: -98.35 },
};
window.ROWDY_MAPKIT_TOKEN = window.ROWDY_CONFIG.MAPKIT_TOKEN;
