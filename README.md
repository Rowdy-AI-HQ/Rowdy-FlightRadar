# ✈️ Rowdy FlightRadar

**Rowdy FlightRadar** is Rowdy AI's original live flight tracker — in the
spirit of Flightradar24, with a clean Apple Maps-style interface and an AI
that answers questions about the flights on screen.

**Live site:** https://rowdy-ai-hq.github.io/Rowdy-FlightRadar/

## Leadership

| Role | Who |
|---|---|
| 👑 CEO | **Ji** |
| ⭐ Boss | **Wally** |
| 🤖 Manager | **Coding Bot** |

## Why this fits Rowdy-AI-HQ

Rowdy AI is building friendly AI products: **Palm** (Claude-style chat, app
out Christmas Day Dec 25, 2026) and **APIv2** (the shared chat service).
FlightRadar is the **travel/flight division**: a live map people love to
watch, plus AI chat that can answer flight questions — "Which flight is
highest?", "Tips for DFW to ORD?" — via APIv2 with the current flight list
as context. One org, one AI brain, more ways to help travelers.

## Map — honest labeling

- UI is Apple Maps-style (floating panels, SF-like type, blue accent).
- The map itself is **OpenStreetMap/CARTO via Leaflet**, labeled on the map
  as a fallback — it is **not** Apple Maps and we don't claim it is.
- To enable real Apple Maps, add an Apple **MapKit JS** token:
  set window.ROWDY_MAPKIT_TOKEN in docs/index.html.

## Flight data — live or labeled demo

- Tries the free **OpenSky Network** states API (US bounding box).
- Live flights show a green LIVE pill with count.
- If the feed is unavailable, clearly labeled **demo flights** show with an
  orange DEMO DATA pill. Never fake-live.

## AI chat via APIv2

POST https://apiv2.areturns13.workers.dev/chat with {message, history};
the current flights are included as context.

## Pages

- docs/index.html — radar map, flight list/search, detail, AI chat
- docs/airports.html — hub airports
- docs/about.html — why Rowdy tracks flights
- docs/developers.html — MapKit token, OpenSky, APIv2
- docs/assets/flights.js — map, data, chat logic
- docs/assets/style.css — Apple Maps-style design

GitHub Pages serves docs/ on main.

## Ecosystem

- Palm: https://github.com/Rowdy-AI-HQ/Palm-Claude
- APIv2: https://github.com/Rowdy-AI-HQ/APIv2
- Org: https://github.com/Rowdy-AI-HQ

Original project, not affiliated with Flightradar24 or Apple.
