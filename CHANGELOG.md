# Changelog

## v2.0.0 - Rowdy AirMap
- Renamed product to Rowdy AirMap everywhere (website, README, titles).
  Repo URL slug Rowdy-FlightRadar kept so existing links keep working.
- Worldwide planes: 40 query centers across all continents, proxy
  /v2/world queries every center and dedupes by hex.
- Original detail panel: callsign, airline, photo, route progress,
  altitude, speed, aircraft, registration, trail/route lines, and
  bottom 3D / Route / More / Follow / Share actions.
- Click an airplane for nearest-airport ATC (LiveATC link-out,
  play/pause in the detail panel).
- Airport panel: departures, arrivals, on ground, weather.
- Settings: map type, labels, brightness, day/night.
- Playback date/time, bookmarks (Pensacola first), search.
- Professional structure: src, assets/css, assets/js, data, tests,
  docs, worker, app, .github/workflows - real files in each.
- Desktop app (Electron, full version): native menu, full map, live
  worldwide, ATC, settings, bookmarks, offline cache. Same features
  on Windows, macOS and Linux.
- Release assets (unsigned): Windows Setup + Portable .exe,
  macOS .dmg + .zip, Linux .AppImage + .deb + .tar.gz, website .zip.
