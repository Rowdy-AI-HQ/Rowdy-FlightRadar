# app - Rowdy AirMap desktop (Electron)

Full desktop version, not a website copy. It bundles docs/ locally and
adds a native menu, offline cache, and the same features on every OS:
full map, live worldwide flights, detail panel (callsign, airline, photo,
route progress, altitude, speed, aircraft, registration), trail/route
lines, 3D / Route / More / Follow / Share, airport panel, settings
(map type, labels, brightness, day/night), playback date/time,
bookmarks (Pensacola first), search, and nearest-airport ATC.

## Run
    cd app && npm install && npm start

## Build (unsigned)
    cd app && npm install && npm run dist

- Windows: Setup (.exe, NSIS) + Portable (.exe)
- macOS: .dmg + .zip
- Linux: .AppImage + .deb + .tar.gz

Builds are unsigned: Windows SmartScreen and macOS Gatekeeper may warn
on first launch. Releases are built by .github/workflows/release.yml.
