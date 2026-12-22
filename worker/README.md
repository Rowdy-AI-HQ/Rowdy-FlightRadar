# worker - Rowdy AirMap ADS-B proxy

Cloudflare Worker (adsb-proxy.js) with edge cache and CORS for the
website and desktop app.

## Routes
- GET /v2/world?dist=250&centers=lat,lon;lat,lon - worldwide planes:
  queries every continent center, dedupes by hex, strips fields.
- GET /v2/lat/{lat}/lon/{lon}/dist/{nm} - single-center live planes.
- GET /route/{callsign} - ADSBdb route enrichment.
- GET /aircraft/{hex} - ADSBdb aircraft enrichment.
- GET /metar/{icao} - AviationWeather.gov METAR (e.g. /metar/KPNS).
- GET /health

## Real-time sources and failover
Live failover order: adsb.fi -> adsb.lol -> adsb.one ->
airplanes.live -> OpenSky Network.
Photos: ADSBdb, with Planespotters fallback in the detail panel.
Weather: AviationWeather.gov METAR + Open-Meteo + RainViewer radar.
ATC: LiveATC link-out (embedding restricted by their terms);
clicking an airplane opens nearest-airport ATC with play/pause.
ADS-B Exchange globe: link-out only unless a licensed API key /
permission is configured - do not scrape their public globe.

Deploy: .github/workflows/deploy-worker.yml (wrangler).
