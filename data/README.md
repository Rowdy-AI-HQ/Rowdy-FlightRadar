# data - Rowdy AirMap data

- airports.json - airport panel + nearest ATC (Pensacola / PNS first).
- airlines.json - ICAO callsign prefix to airline name.
- centers.json - worldwide ADS-B query centers, all continents.
  The worker /v2/world endpoint queries every center and dedupes by hex.

Live flight data comes from ADS-B providers via worker/adsb-proxy.js.
Airport weather comes from Open-Meteo. ATC audio links out to LiveATC.
