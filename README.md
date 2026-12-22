# Rowdy AirMap

**Rowdy AirMap** is Rowdy AI's original worldwide live flight tracker,
with a clean map interface and an AI that answers questions about the
flights on screen.

**Live site:** https://rowdy-ai-hq.github.io/Rowdy-FlightRadar/

> Product name is **Rowdy AirMap** everywhere. The repository URL slug
> `Rowdy-FlightRadar` is kept on purpose so existing links keep working.

## Leadership

| Role | Who |
|---|---|
| 👑 CEO | **Ji** |
| ⭐ Boss | **Wally** |
| 🤖 Manager | **Coding Bot** |

Rowdy AirMap is the **travel/flight division** of Rowdy-AI-HQ, alongside
Palm and APIv2.

## Features

- **Worldwide planes, not just US** — 40 query centers across all
  continents; the proxy queries every center and dedupes by hex.
- **Original detail panel** — callsign, airline, photo, route progress,
  altitude, speed, aircraft, registration, trail/route lines, and
  bottom **3D / Route / More / Follow / Share** actions.
- **Click an airplane** for nearest-airport ATC audio (LiveATC
  link-out, play/pause in the detail panel, popup-blocked failover).
- **Airport panel** — departures, arrivals, on ground, weather/METAR.
- **Settings** — map type (satellite/streets/dark/light), labels,
  brightness, day/night.
- **Playback** date/time, **bookmarks** (Pensacola / PNS first),
  **search** flights, aircraft, registrations, airports and cities.
- **Desktop app** — full Electron version (not a website copy):
  native menu, full map, live worldwide, ATC, settings, bookmarks,
  offline cache. Same features on Windows, macOS and Linux.

## Downloads (unsigned)

GitHub Releases publish, for alpha/beta prereleases and stable:

- Windows: Setup `.exe` + Portable `.exe`
- macOS: `.dmg` + `.zip`
- Linux: `.AppImage` + `.deb` + `.tar.gz`
- Website: `Rowdy-AirMap-website.zip`

Builds are **unsigned** — Windows SmartScreen and macOS Gatekeeper
may warn on first launch.

## Real-time sources and failover

- Live ADS-B failover: **adsb.fi → adsb.lol → adsb.one →
  airplanes.live → OpenSky Network**, via `worker/adsb-proxy.js`
  (`/v2/world`, edge-cached).
- Photos: **ADSBdb**, with **Planespotters** fallback.
- Weather: **AviationWeather.gov METAR**, **Open-Meteo**,
  **RainViewer** radar.
- ATC: **LiveATC** link-out (embedding is restricted by their terms).
- **ADS-B Exchange** globe: link-out only unless a licensed API key /
  permission is configured — we do not scrape their public globe.
- Map: Esri World Imagery satellite + OpenStreetMap/CARTO labels;
  optional Apple MapKit JS token. Not affiliated with Flightradar24.

Demo flights, when shown, are always labeled **DEMO**.

## Repository structure

| Folder | What |
|---|---|
| `src/` | Shared flight math (haversine, progress, dedupe, nearest airport) |
| `assets/css/`, `assets/js/` | Design tokens, detail-panel helpers |
| `data/` | Airports, airlines, worldwide query centers (JSON) |
| `tests/` | Node tests: flight math, syntax, rename, structure |
| `docs/` | Website (GitHub Pages) — map, FULL, classic, airports, about |
| `worker/` | Cloudflare ADS-B proxy (worldwide, METAR, enrichment) |
| `app/` | Electron desktop app (native menu, offline cache) |
| `.github/workflows/` | CI, worker deploy, desktop + website releases |

## Develop

    npm test
    cd app && npm install && npm start   # desktop
    cd app && npm run dist               # unsigned packages


## Tech stack

- **MapLibre GL WebGL** (Mapbox-style, no token needed), smooth 3D pitch/bearing.
- Live ADS-B via Cloudflare proxy failover: adsb.fi, adsb.lol, adsb.one, airplanes.live, OpenSky.
- ATC: LiveATC link-out. Photos: ADSBdb/Planespotters. Weather: AviationWeather METAR, Open-Meteo, RainViewer.
- Exact Mapbox maps would need Ji's Mapbox token; MapLibre is the no-token equivalent used here.
- Founder: **Jayden Imel, CEO**.
